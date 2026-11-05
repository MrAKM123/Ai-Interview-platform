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
 * Orchestrates STT, VAD silence gating, LLM streaming, TTS generation,
 * and post-interview automated evaluation reporting.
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
    const session = {
      socketId: socket.id,
      sessionToken,
      role,
      candidateId,
      startTime: Date.now(),
      state: TurnState.WAITING_FOR_USER,
      candidateTranscriptAccumulator: '',
      silenceTimer: null,
      silenceThresholdMs: 2000,
      conversationHistory: [
        {
          role: 'assistant',
          content: `Hi there! I'm Alex, your technical interviewer today for the ${role} role at hireYou. Whenever you're ready, let's begin by discussing your experience with real-time web applications and distributed systems.`,
          timestamp: new Date(),
        },
      ],
    };

    this.sessions.set(socket.id, session);
    console.log(`[InterviewManager] Initialized interview session for socket: ${socket.id} (Token: ${sessionToken})`);

    // Create STT WebSocket stream
    sttService.createLiveStream(socket.id, { sampleRate: 16000 });

    socket.emit('turn_state_change', { state: session.state });
    socket.emit('ai_initial_greeting', {
      greeting: session.conversationHistory[0].content,
      role: session.role,
    });

    // Ensure session document exists or is initialized in store
    try {
      await sessionStore.saveSession({
        sessionToken,
        role,
        status: 'in_progress',
        startedAt: new Date(),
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
   * Silence confirmed: Lock candidate turn & trigger LLM + TTS pipeline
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

    try {
      this.io.to(socketId).emit('ai_response_start', { timestamp: Date.now() });

      const response = await llmService.streamInterviewResponse({
        conversationHistory: session.conversationHistory.slice(-6).map(h => ({ role: h.role, content: h.content })),
        candidateResponse: userText,
        role: session.role,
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
  async endInterview(socketId) {
    const session = this.sessions.get(socketId);
    if (!session) return;

    session.state = TurnState.INTERVIEW_ENDED;
    if (session.silenceTimer) {
      clearTimeout(session.silenceTimer);
      session.silenceTimer = null;
    }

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
      });

      // Dispatch async LLM-as-a-Judge evaluation task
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
