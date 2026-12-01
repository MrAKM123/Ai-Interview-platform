import { sttService } from '../services/sttService.js';
import { llmService } from '../services/llmService.js';
import { ttsService } from '../services/ttsService.js';
import { evaluationService } from '../services/evaluationService.js';
import { Session } from '../models/Session.js';
import { sessionStore } from '../services/sessionStore.js';

/**
 * Turn-Taking States
 */
export const TurnState = {
  WAITING_FOR_USER: 'WAITING_FOR_USER',
  USER_SPEAKING: 'USER_SPEAKING',
  USER_PAUSED: 'USER_PAUSED',
  AI_THINKING: 'AI_THINKING',
  AI_SPEAKING: 'AI_SPEAKING',
  INTERVIEW_ENDED: 'INTERVIEW_ENDED',
};

/**
 * InterviewSessionManager
 * Orchestrates STT, VAD silence gating, configured question progression,
 * LLM streaming (Gemini/Groq), TTS generation, and post-interview automated evaluation.
 */
export class InterviewSessionManager {
  constructor(io) {
    this.io = io;
    this.sessions = new Map(); // socketId -> SessionContext
    this._bindSTTEvents();
  }

  _bindSTTEvents() {
    sttService.on('transcript', ({ socketId, transcript, isFinal, speechFinal }) => {
      this.handleCandidateTranscript(socketId, { transcript, isFinal, speechFinal });
    });

    sttService.on('speech:start', ({ socketId }) => {
      this.handleCandidateSpeechStart(socketId);
    });

    sttService.on('speech:end', ({ socketId }) => {
      this.handleCandidateSpeechEnd(socketId);
    });
  }

  /**
   * Initialize context for connected interview socket
   */
  async initSession(socket, sessionToken, role = 'Senior Full-Stack Engineer', candidateId = null) {
    // 1. Check if session was already configured in sessionStore
    let existingSession = null;
    try {
      existingSession = await sessionStore.getSession(sessionToken);
    } catch (err) {
      console.warn('[InterviewManager] Check existing session note:', err.message);
    }

    const assignedRole = existingSession?.role || role || 'Senior Full-Stack Engineer';
    const configuredQuestions = existingSession?.configuredQuestions || [];
    const initialIndex = existingSession?.currentQuestionIndex || 0;
    const durationMinutes = existingSession?.durationMinutes || 30;
    const interviewType = existingSession?.interviewType || 'technical';
    const interactionMode = existingSession?.interactionMode || 'audio';
    const difficulty = existingSession?.difficulty || 'medium';
    const topics = existingSession?.topics || [];

    let initialGreeting = `Hi there! I'm Ananya, your technical interviewer today for the ${assignedRole} position at hireYou. Whenever you're ready, let's begin by discussing your background and core architectural experience.`;
    
    if (configuredQuestions.length > 0) {
      const q = configuredQuestions[initialIndex];
      initialGreeting = `Hi there! I'm Ananya, your interviewer today for the ${assignedRole} role. We've prepared a focused series of ${configuredQuestions.length} questions. Let's begin: ${q.questionText || q}`;
    }

    const session = {
      socketId: socket.id,
      sessionToken,
      role: assignedRole,
      interviewType,
      interactionMode,
      difficulty,
      durationMinutes,
      topics,
      candidateId,
      startTime: Date.now(),
      state: TurnState.WAITING_FOR_USER,
      candidateTranscriptAccumulator: '',
      silenceTimer: null,
      silenceThresholdMs: 2000,
      configuredQuestions,
      currentQuestionIndex: initialIndex,
      conversationHistory: existingSession?.transcript?.length
        ? existingSession.transcript.map((t) => ({
            role: t.speaker === 'ai' ? 'assistant' : 'user',
            content: t.text,
            timestamp: t.timestamp || new Date(),
          }))
        : [
            {
              role: 'assistant',
              content: initialGreeting,
              timestamp: new Date(),
            },
          ],
    };

    this.sessions.set(socket.id, session);
    console.log(`[InterviewManager] Initialized interview session for socket: ${socket.id} (Token: ${sessionToken}, Mode: ${interactionMode}, Questions: ${configuredQuestions.length})`);

    // Create STT WebSocket stream when in audio mode
    if (interactionMode === 'audio') {
      sttService.createLiveStream(socket.id, { sampleRate: 16000 });
    }

    socket.emit('turn_state_change', { state: session.state });

    // Emit session_ready BEFORE ai_initial_greeting so client knows interactionMode immediately
    socket.emit('session_ready', {
      sessionToken,
      role: session.role,
      interviewType: session.interviewType,
      interactionMode: session.interactionMode,
      difficulty: session.difficulty,
      durationMinutes: session.durationMinutes,
      topics: session.topics,
      configuredQuestions: session.configuredQuestions,
      currentQuestionIndex: session.currentQuestionIndex,
      totalQuestions: session.configuredQuestions.length,
      currentQuestion: session.configuredQuestions[session.currentQuestionIndex] || null,
      serverSttActive: sttService.isConfigured(),
    });

    socket.emit('ai_initial_greeting', {
      greeting: session.conversationHistory[0].content,
      role: session.role,
      interactionMode: session.interactionMode,
    });

    // Ensure session document exists or is updated in store
    try {
      await sessionStore.saveSession({
        sessionToken,
        role: session.role,
        status: 'in_progress',
        startedAt: new Date(),
        configuredQuestions: session.configuredQuestions,
        currentQuestionIndex: session.currentQuestionIndex,
        socketConnectionInfo: {
          socketId: socket.id,
          connectedAt: new Date(),
        },
      });
    } catch (err) {
      console.warn('[InterviewManager] Session initialize note:', err.message);
    }

    return session;
  }

  /**
   * Handle candidate starting to speak
   */
  handleCandidateSpeechStart(socketId) {
    const session = this.sessions.get(socketId);
    if (!session || session.state === TurnState.INTERVIEW_ENDED) return;

    if (session.silenceTimer) {
      clearTimeout(session.silenceTimer);
      session.silenceTimer = null;
    }

    if (session.state !== TurnState.USER_SPEAKING && session.state !== TurnState.AI_SPEAKING) {
      session.state = TurnState.USER_SPEAKING;
      this.io.to(socketId).emit('turn_state_change', { state: session.state });
    }
  }

  /**
   * Handle incoming live transcription from STT
   */
  handleCandidateTranscript(socketId, { transcript, isFinal, speechFinal }) {
    const session = this.sessions.get(socketId);
    if (!session || session.state === TurnState.INTERVIEW_ENDED) return;

    if (session.silenceTimer) {
      clearTimeout(session.silenceTimer);
      session.silenceTimer = null;
    }

    if (isFinal) {
      session.candidateTranscriptAccumulator += (session.candidateTranscriptAccumulator ? ' ' : '') + transcript;
      this.io.to(socketId).emit('candidate_transcript_final', {
        text: session.candidateTranscriptAccumulator,
        chunk: transcript,
      });

      session.state = TurnState.USER_PAUSED;
      this.io.to(socketId).emit('turn_state_change', { state: session.state });

      session.silenceTimer = setTimeout(() => {
        this.commitCandidateTurn(socketId);
      }, session.silenceThresholdMs);

    } else {
      this.io.to(socketId).emit('candidate_transcript_interim', {
        interimText: transcript,
        accumulatedText: session.candidateTranscriptAccumulator,
      });
    }
  }

  /**
   * Handle candidate pausing / speech end
   */
  handleCandidateSpeechEnd(socketId) {
    const session = this.sessions.get(socketId);
    if (!session || session.state === TurnState.INTERVIEW_ENDED) return;

    if (session.candidateTranscriptAccumulator.trim().length > 0 && !session.silenceTimer) {
      session.state = TurnState.USER_PAUSED;
      this.io.to(socketId).emit('turn_state_change', { state: session.state });

      session.silenceTimer = setTimeout(() => {
        this.commitCandidateTurn(socketId);
      }, session.silenceThresholdMs);
    }
  }

  /**
   * Handle candidate submitting written text or Web Speech API input directly
   */
  async handleCandidateTextAnswer(socketId, text) {
    const session = this.sessions.get(socketId);
    if (!session || session.state === TurnState.INTERVIEW_ENDED) return;

    if (session.silenceTimer) {
      clearTimeout(session.silenceTimer);
      session.silenceTimer = null;
    }

    session.candidateTranscriptAccumulator = text;
    const commitPromise = this.commitCandidateTurn(socketId);
    session.pendingTurnPromise = commitPromise;
    await commitPromise;
    if (session.pendingTurnPromise === commitPromise) {
      session.pendingTurnPromise = null;
    }
  }

  /**
   * Skip directly to next configured question
   */
  async skipToNextQuestion(socketId) {
    const session = this.sessions.get(socketId);
    if (!session || session.state === TurnState.INTERVIEW_ENDED) return;

    if (session.configuredQuestions.length > 0 && session.currentQuestionIndex < session.configuredQuestions.length - 1) {
      session.currentQuestionIndex += 1;
      const nextQ = session.configuredQuestions[session.currentQuestionIndex];
      const prompt = `Let's move ahead to the next question: ${nextQ.questionText || nextQ}`;

      session.conversationHistory.push({
        role: 'assistant',
        content: prompt,
        timestamp: new Date(),
      });

      this.io.to(socketId).emit('ai_response_complete', {
        fullText: prompt,
        latencyMs: 50,
      });

      this.io.to(socketId).emit('question_updated', {
        currentQuestionIndex: session.currentQuestionIndex,
        totalQuestions: session.configuredQuestions.length,
        currentQuestion: nextQ,
      });
    }
  }

  /**
   * Silence confirmed or answer submitted: Lock candidate turn & trigger LLM + TTS pipeline
   */
  async commitCandidateTurn(socketId) {
    const session = this.sessions.get(socketId);
    if (!session || session.state === TurnState.INTERVIEW_ENDED) return;

    const userText = session.candidateTranscriptAccumulator.trim();
    if (!userText) {
      session.state = TurnState.WAITING_FOR_USER;
      this.io.to(socketId).emit('turn_state_change', { state: session.state });
      return;
    }

    session.candidateTranscriptAccumulator = '';
    session.state = TurnState.AI_THINKING;
    this.io.to(socketId).emit('turn_state_change', { state: session.state });
    this.io.to(socketId).emit('candidate_turn_committed', { text: userText });

    session.conversationHistory.push({
      role: 'user',
      content: userText,
      timestamp: new Date(),
    });

    console.log(`[InterviewManager] Candidate turn committed: "${userText}"`);

    const sentenceBuffer = ttsService.createSentenceBuffer({
      onSentenceReady: (sentence) => {
        ttsService.synthesizeAndStream({
          text: sentence,
          onStart: () => {
            if (session.state !== TurnState.AI_SPEAKING) {
              session.state = TurnState.AI_SPEAKING;
              this.io.to(socketId).emit('turn_state_change', { state: session.state });
            }
          },
          onAudioChunk: (audioBuffer) => {
            this.io.to(socketId).emit('ai_audio_chunk', audioBuffer);
          },
        });
      },
    });

    // Check questions in pipeline
    const currentQ = session.configuredQuestions[session.currentQuestionIndex] || null;
    const nextQ = session.configuredQuestions[session.currentQuestionIndex + 1] || null;

    try {
      this.io.to(socketId).emit('ai_response_start', { timestamp: Date.now() });

      await llmService.streamInterviewResponse({
        conversationHistory: session.conversationHistory.slice(-6).map((h) => ({
          role: h.role,
          content: h.content,
        })),
        candidateResponse: userText,
        role: session.role,
        currentQuestion: currentQ,
        nextQuestion: nextQ,
        onToken: (token) => {
          this.io.to(socketId).emit('ai_token', { token });
          sentenceBuffer.addToken(token);
        },
        onComplete: (result) => {
          sentenceBuffer.flush();
          session.conversationHistory.push({
            role: 'assistant',
            content: result.fullText,
            timestamp: new Date(),
          });

          this.io.to(socketId).emit('ai_response_complete', {
            fullText: result.fullText,
            latencyMs: result.totalLatencyMs,
          });

          // Advance question index if there was a next question
          if (nextQ && session.currentQuestionIndex < session.configuredQuestions.length - 1) {
            session.currentQuestionIndex += 1;
            this.io.to(socketId).emit('question_updated', {
              currentQuestionIndex: session.currentQuestionIndex,
              totalQuestions: session.configuredQuestions.length,
              currentQuestion: session.configuredQuestions[session.currentQuestionIndex],
            });
          }

          setTimeout(() => {
            if (session.state !== TurnState.INTERVIEW_ENDED) {
              session.state = TurnState.WAITING_FOR_USER;
              this.io.to(socketId).emit('turn_state_change', { state: session.state });
            }
          }, 800);
        },
      });

    } catch (error) {
      console.error(`[InterviewManager] Pipeline Error:`, error);
      this.io.to(socketId).emit('pipeline_error', { message: error.message });
      session.state = TurnState.WAITING_FOR_USER;
      this.io.to(socketId).emit('turn_state_change', { state: session.state });
    }
  }

  /**
   * Conclude interview, persist full transcript to MongoDB, and trigger async scoring
   */
  async endInterview(socketId, { finalAnswer = '' } = {}) {
    const session = this.sessions.get(socketId);
    if (!session) return;

    if (session.silenceTimer) {
      clearTimeout(session.silenceTimer);
      session.silenceTimer = null;
    }

    // Wait for any in-flight answer turn to complete before sealing transcript
    if (session.pendingTurnPromise) {
      try {
        await session.pendingTurnPromise;
      } catch {}
    }

    const trailingText = String(finalAnswer || session.candidateTranscriptAccumulator || '').trim();
    session.candidateTranscriptAccumulator = '';
    if (trailingText) {
      const lastTurn = session.conversationHistory[session.conversationHistory.length - 1];
      if (!lastTurn || lastTurn.role !== 'user' || lastTurn.content !== trailingText) {
        session.conversationHistory.push({
          role: 'user',
          content: trailingText,
          timestamp: new Date(),
        });
        this.io.to(socketId).emit('candidate_turn_committed', { text: trailingText });
      }
    }

    session.state = TurnState.INTERVIEW_ENDED;

    this.io.to(socketId).emit('turn_state_change', { state: TurnState.INTERVIEW_ENDED });
    this.io.to(socketId).emit('interview_evaluating', {
      message: 'Interview completed. Generating executive LLM evaluation report...',
      sessionToken: session.sessionToken,
    });

    // Format transcript turns for database persistence
    const transcriptTurns = session.conversationHistory.map((turn) => ({
      speaker: turn.role === 'assistant' ? 'ai' : 'candidate',
      text: turn.content,
      timestamp: turn.timestamp || new Date(),
    }));

    const durationSeconds = Math.round((Date.now() - session.startTime) / 1000);

    try {
      // Find or create session document
      let doc = await sessionStore.saveSession({
        sessionToken: session.sessionToken,
        role: session.role,
        transcript: transcriptTurns,
        status: 'evaluating',
        durationSeconds,
        endedAt: new Date(),
        configuredQuestions: session.configuredQuestions,
        currentQuestionIndex: session.currentQuestionIndex,
      });

      // Dispatch async LLM-as-a-Judge evaluation task (Gemini / Groq)
      const report = await evaluationService.evaluateSession(doc);

      this.io.to(socketId).emit('interview_evaluated', {
        sessionToken: session.sessionToken,
        report,
        transcript: transcriptTurns,
      });

      return { sessionToken: session.sessionToken, report };
    } catch (err) {
      console.error('[InterviewManager End Error]', err);
      this.io.to(socketId).emit('evaluation_error', { message: err.message });
    }
  }

  /**
   * Route incoming audio buffer to STT
   */
  processAudioChunk(socketId, buffer) {
    sttService.sendAudioChunk(socketId, buffer);
  }

  /**
   * Cleanup session
   */
  destroySession(socketId) {
    const session = this.sessions.get(socketId);
    if (session && session.silenceTimer) {
      clearTimeout(session.silenceTimer);
    }
    sttService.closeStream(socketId);
    this.sessions.delete(socketId);
    console.log(`[InterviewManager] Destroyed session for socket: ${socketId}`);
  }
}
