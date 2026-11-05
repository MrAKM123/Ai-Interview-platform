import React, { useState, useEffect, useRef } from 'react';
import { useAudioStream } from '../hooks/useAudioStream';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { socket } from '../services/socket';
import { useAppStore } from '../store/useAppStore';
import {
  Mic,
  MicOff,
  Square,
  Play,
  Volume2,
  VolumeX,
  Activity,
  Zap,
  AlertCircle,
  Sparkles,
  Bot,
  User,
  Clock,
  Send,
  Loader2,
  FileCheck,
  CheckCircle,
  ChevronRight,
  HelpCircle,
  SkipForward,
  FastForward,
} from 'lucide-react';

export default function AudioStreamStudio({
  initialSessionToken = '',
  onOpenReport = null,
}) {
  const {
    isConnected,
    turnState,
    candidateInterim,
    aiCurrentTokenStream,
    conversation,
    setTurnState,
    setCandidateInterim,
    appendAiToken,
    clearAiTokenStream,
    addConversationTurn,
    addLog,
  } = useAppStore();

  const [sessionToken, setSessionToken] = useState(
    initialSessionToken || 'demo-session-room-101'
  );
  const [role, setRole] = useState('Senior Full-Stack Engineer');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [hasJoined, setHasJoined] = useState(false);

  // Configured Questions Pipeline
  const [configuredQuestions, setConfiguredQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [showKeyPoints, setShowKeyPoints] = useState(false);

  // Timer state
  const [timeLeft, setTimeLeft] = useState(30 * 60); // 30 minutes in seconds
  const [timerActive, setTimerActive] = useState(false);

  // Speech Synthesis & Recognition
  const [isSpeechSynthEnabled, setIsSpeechSynthEnabled] = useState(true);
  const [isDictating, setIsDictating] = useState(false);
  const recognitionRef = useRef(null);
  const chatScrollRef = useRef(null);

  const {
    isPlaying: isAiAudioPlaying,
    enqueueAudioChunk,
    stopAll: stopAiAudio,
    unlockAudioContext,
  } = useAudioPlayer();

  const {
    isRecording,
    isMuted,
    audioLevel,
    startRecording,
    stopRecording,
    toggleMute,
  } = useAudioStream({
    sessionToken,
    timeslice: 250,
  });

  // Sync initialSessionToken prop
  useEffect(() => {
    if (initialSessionToken && initialSessionToken !== sessionToken) {
      setSessionToken(initialSessionToken);
    }
  }, [initialSessionToken]);

  // Auto scroll transcript
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [conversation, aiCurrentTokenStream, candidateInterim]);

  // Countdown timer
  useEffect(() => {
    let interval = null;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerActive, timeLeft]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Browser Speech Synthesis (interviewer speaking out loud)
  const speakText = (text) => {
    if (!isSpeechSynthEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      // Prefer standard English voice if available
      const voices = window.speechSynthesis.getVoices();
      const naturalVoice = voices.find(
        (v) => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel'))
      );
      if (naturalVoice) utterance.voice = naturalVoice;

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('[SpeechSynthesis Note]', err.message);
    }
  };

  // Browser Speech Recognition (Web Speech API dictation)
  const toggleDictation = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Web Speech Recognition API is not supported in this browser. Please use Chrome or type your answer.');
      return;
    }

    if (isDictating) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsDictating(false);
    } else {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
          let currentTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setTextInput((prev) => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${currentTranscript}` : currentTranscript;
          });
        };

        recognition.onerror = (err) => {
          console.warn('[SpeechRecognition Error]', err);
          setIsDictating(false);
        };

        recognition.onend = () => {
          setIsDictating(false);
        };

        recognition.start();
        recognitionRef.current = recognition;
        setIsDictating(true);
      } catch (err) {
        console.warn('[SpeechRecognition Start Error]', err);
        setIsDictating(false);
      }
    }
  };

  // Socket Event Subscriptions
  useEffect(() => {
    const handleInitialGreeting = ({ greeting, role: assignedRole }) => {
      addConversationTurn({
        speaker: 'ai',
        text: greeting,
      });
      addLog(`AI Interviewer Alex joined for role: ${assignedRole}`, 'success');
      speakText(greeting);
    };

    const handleTurnStateChange = ({ state }) => {
      setTurnState(state);
      addLog(`Turn state: ${state}`, 'info');

      if (state === 'USER_SPEAKING') {
        stopAiAudio();
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      }
    };

    const handleCandidateInterim = ({ interimText }) => {
      setCandidateInterim(interimText);
    };

    const handleCandidateFinal = ({ text }) => {
      setCandidateInterim(text);
    };

    const handleCandidateCommitted = ({ text }) => {
      setCandidateInterim('');
      addConversationTurn({
        speaker: 'candidate',
        text,
      });
    };

    const handleAiResponseStart = () => {
      clearAiTokenStream();
    };

    const handleAiToken = ({ token }) => {
      appendAiToken(token);
    };

    const handleAiResponseComplete = ({ fullText, latencyMs }) => {
      addConversationTurn({
        speaker: 'ai',
        text: fullText,
      });
      clearAiTokenStream();
      addLog(`AI response complete (${latencyMs}ms)`, 'success');
      speakText(fullText);
    };

    const handleAiAudioChunk = (audioChunk) => {
      enqueueAudioChunk(audioChunk);
    };

    const handleSessionReady = (data) => {
      if (data.role) setRole(data.role);
      if (data.configuredQuestions) {
        setConfiguredQuestions(data.configuredQuestions);
      }
      if (typeof data.currentQuestionIndex === 'number') {
        setCurrentQuestionIndex(data.currentQuestionIndex);
      }
      if (data.currentQuestion) {
        setCurrentQuestion(data.currentQuestion);
      }
      setHasJoined(true);
      setTimerActive(true);
    };

    const handleQuestionUpdated = (data) => {
      setCurrentQuestionIndex(data.currentQuestionIndex);
      if (data.currentQuestion) {
        setCurrentQuestion(data.currentQuestion);
      }
      addLog(`Advanced to question ${data.currentQuestionIndex + 1} of ${data.totalQuestions}`, 'info');
    };

    const handleInterviewEvaluating = (data) => {
      setIsEvaluating(true);
      setTimerActive(false);
      addLog(data.message, 'info');
    };

    const handleInterviewEvaluated = (data) => {
      setIsEvaluating(false);
      addLog(`Evaluation completed for session: ${data.sessionToken}`, 'success');
      if (onOpenReport) {
        onOpenReport({
          sessionToken: data.sessionToken,
          report: data.report,
          transcript: data.transcript,
        });
      }
    };

    socket.on('ai_initial_greeting', handleInitialGreeting);
    socket.on('turn_state_change', handleTurnStateChange);
    socket.on('candidate_transcript_interim', handleCandidateInterim);
    socket.on('candidate_transcript_final', handleCandidateFinal);
    socket.on('candidate_turn_committed', handleCandidateCommitted);
    socket.on('ai_response_start', handleAiResponseStart);
    socket.on('ai_token', handleAiToken);
    socket.on('ai_response_complete', handleAiResponseComplete);
    socket.on('ai_audio_chunk', handleAiAudioChunk);
    socket.on('session_ready', handleSessionReady);
    socket.on('question_updated', handleQuestionUpdated);
    socket.on('interview_evaluating', handleInterviewEvaluating);
    socket.on('interview_evaluated', handleInterviewEvaluated);

    return () => {
      socket.off('ai_initial_greeting', handleInitialGreeting);
      socket.off('turn_state_change', handleTurnStateChange);
      socket.off('candidate_transcript_interim', handleCandidateInterim);
      socket.off('candidate_transcript_final', handleCandidateFinal);
      socket.off('candidate_turn_committed', handleCandidateCommitted);
      socket.off('ai_response_start', handleAiResponseStart);
      socket.off('ai_token', handleAiToken);
      socket.off('ai_response_complete', handleAiResponseComplete);
      socket.off('ai_audio_chunk', handleAiAudioChunk);
      socket.off('session_ready', handleSessionReady);
      socket.off('question_updated', handleQuestionUpdated);
      socket.off('interview_evaluating', handleInterviewEvaluating);
      socket.off('interview_evaluated', handleInterviewEvaluated);
    };
  }, [
    addConversationTurn,
    setTurnState,
    setCandidateInterim,
    appendAiToken,
    clearAiTokenStream,
    enqueueAudioChunk,
    stopAiAudio,
    addLog,
    onOpenReport,
    isSpeechSynthEnabled,
  ]);

  const handleJoinSession = () => {
    if (!isConnected) return;
    unlockAudioContext();
    socket.emit('join_session', {
      sessionToken,
      role,
      candidateId: 'cand_demo_01',
    });
    setHasJoined(true);
    setTimerActive(true);
    addLog(`Joined interview session: ${sessionToken}`, 'info');
  };

  const handleToggleStream = async () => {
    await unlockAudioContext();
    if (isRecording) {
      stopRecording();
      addLog('Audio capture stopped', 'info');
    } else {
      if (!isConnected) {
        addLog('Cannot stream audio: Socket not connected to server', 'error');
        return;
      }
      if (!hasJoined) {
        handleJoinSession();
      }
      startRecording();
      addLog('Microphone streaming live (Deepgram STT & VAD active)', 'info');
    }
  };

  const handleSendTextAnswer = (e) => {
    if (e) e.preventDefault();
    const clean = textInput.trim();
    if (!clean || !isConnected) return;

    if (!hasJoined) {
      handleJoinSession();
    }

    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsDictating(false);
    }

    socket.emit('candidate_text_answer', { text: clean });
    setTextInput('');
    addLog('Candidate answer submitted', 'info');
  };

  const handleSkipQuestion = () => {
    if (!isConnected) return;
    socket.emit('skip_question');
  };

  const handleEndInterview = () => {
    if (!isConnected) return;
    if (isRecording) {
      stopRecording();
    }
    stopAiAudio();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsEvaluating(true);
    socket.emit('end_interview');
    addLog('Ending interview and requesting LLM-as-a-Judge scorecard...', 'info');
  };

  const getTurnStateBadge = () => {
    if (turnState === 'INTERVIEW_ENDED' || isEvaluating) {
      return {
        label: isEvaluating ? 'Evaluating Interview Scorecard...' : 'Interview Completed',
        className: 'bg-indigo-950/80 text-indigo-300 border-indigo-700 animate-pulse',
      };
    }

    switch (turnState) {
      case 'USER_SPEAKING':
        return {
          label: 'Candidate Speaking...',
          className: 'bg-emerald-950/80 text-emerald-300 border-emerald-700 animate-pulse',
        };
      case 'USER_PAUSED':
        return {
          label: 'Silence Gating (VAD Hold)...',
          className: 'bg-amber-950/80 text-amber-300 border-amber-700',
        };
      case 'AI_THINKING':
        return {
          label: 'AI Reasoning & Grading...',
          className: 'bg-purple-950/80 text-purple-300 border-purple-700 animate-pulse',
        };
      case 'AI_SPEAKING':
        return {
          label: 'AI Interviewer Speaking',
          className: 'bg-teal-950/80 text-teal-300 border-teal-700',
        };
      default:
        return {
          label: 'Listening for Candidate',
          className: 'bg-slate-800/80 text-slate-300 border-slate-700',
        };
    }
  };

  const stateBadge = getTurnStateBadge();
  const totalQ = Math.max(configuredQuestions.length, 1);
  const activeQNumber = currentQuestionIndex + 1;
  const progressPercent = Math.round((activeQNumber / totalQ) * 100);

  return (
    <div className="space-y-6">
      {/* Studio Header & Metrics Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h1 className="text-lg font-bold text-white tracking-tight">
                Live AI Mock Interview Studio
              </h1>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                {role}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Google Gemini & Real-Time Turn-Taking • Dual Voice & Text Input Mode
            </p>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Timer */}
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{formatTimer(timeLeft)}</span>
            </div>

            {/* Turn State Badge */}
            <div
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border ${stateBadge.className}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {stateBadge.label}
            </div>

            {!hasJoined && (
              <button
                onClick={handleJoinSession}
                disabled={!isConnected || isEvaluating}
                className="text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3.5 py-1.5 rounded-lg transition-colors shadow-sm disabled:opacity-50"
              >
                Join Studio
              </button>
            )}

            <button
              onClick={handleEndInterview}
              disabled={!isConnected || isEvaluating}
              className="text-xs font-semibold bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/80 px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
            >
              {isEvaluating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileCheck className="w-3.5 h-3.5" />
              )}
              End & Generate Scorecard
            </button>
          </div>
        </div>

        {/* Question Progress Pipeline */}
        {configuredQuestions.length > 0 && (
          <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span className="font-semibold text-slate-200">
                  Question {activeQNumber} of {totalQ}
                </span>
                <span className="font-mono text-emerald-400 font-bold">{progressPercent}% Completed</span>
              </div>
              <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSkipQuestion}
                disabled={activeQNumber >= totalQ || isEvaluating}
                className="text-xs text-slate-300 hover:text-white bg-slate-950 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5 text-slate-400" />
                <span>Next Question</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active Question Display Card */}
      {currentQuestion && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-md relative">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800 text-emerald-400 font-semibold">
                {currentQuestion.category || 'Technical'}
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                Difficulty: {currentQuestion.difficulty || 'Medium'}
              </span>
            </div>

            {currentQuestion.expectedPoints?.length > 0 && (
              <button
                onClick={() => setShowKeyPoints(!showKeyPoints)}
                className="text-[11px] text-slate-400 hover:text-emerald-400 flex items-center gap-1 transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showKeyPoints ? 'Hide Criteria' : 'View Scoring Rubric'}</span>
              </button>
            )}
          </div>

          <h3 className="text-sm sm:text-base font-semibold text-white leading-relaxed">
            {currentQuestion.questionText || currentQuestion}
          </h3>

          {showKeyPoints && currentQuestion.expectedPoints?.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-400 space-y-1 bg-slate-950/60 p-3 rounded-lg border">
              <span className="font-semibold text-slate-300 block mb-1">
                Expected Rubric Criteria:
              </span>
              <ul className="list-disc list-inside space-y-0.5 text-slate-400">
                {currentQuestion.expectedPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Studio Workspace: Left Controls & Right Conversation Transcript */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Voice Audio Visualizer & Input Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Live Mic Visualizer */}
          <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span>Microphone Signal</span>
              </div>
              <span className="text-xs font-mono text-emerald-400 font-bold">
                {audioLevel}%
              </span>
            </div>

            {/* Audio Level Bar */}
            <div className="w-full bg-slate-950 rounded-full h-2.5 p-0.5 overflow-hidden border border-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  audioLevel > 75
                    ? 'bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.max(4, audioLevel)}%` }}
              />
            </div>

            {/* Visualizer Wave Bars */}
            <div className="flex items-end justify-between h-9 px-1 gap-1">
              {[...Array(20)].map((_, i) => {
                const dynamicHeight =
                  isRecording && !isMuted
                    ? Math.max(10, Math.min(100, audioLevel * (0.4 + Math.sin(i + Date.now() / 200) * 0.6)))
                    : 8;
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-sm transition-all duration-100 ${
                      isRecording && !isMuted
                        ? 'bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.5)]'
                        : 'bg-slate-800'
                    }`}
                    style={{ height: `${dynamicHeight}%` }}
                  />
                );
              })}
            </div>

            {/* Stream Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleToggleStream}
                disabled={!isConnected || isEvaluating}
                className={`flex-1 py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-50 ${
                  isRecording
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" /> Stop Live Voice
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" /> Start Continuous Voice
                  </>
                )}
              </button>

              {isRecording && (
                <button
                  onClick={toggleMute}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                    isMuted
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {isMuted ? 'Unmute' : 'Mute'}
                </button>
              )}
            </div>
          </div>

          {/* Text & Speech-to-Text Input Mode (Edit Before Submit) */}
          <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                Dictate or Type Your Answer
              </span>
              <button
                type="button"
                onClick={toggleDictation}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 border transition-colors ${
                  isDictating
                    ? 'bg-rose-950 border-rose-800 text-rose-300 animate-pulse'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mic className="w-3 h-3 text-emerald-400" />
                <span>{isDictating ? 'Dictating (Click to stop)' : 'Dictate with Web Speech'}</span>
              </button>
            </div>

            <form onSubmit={handleSendTextAnswer} className="space-y-3">
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                rows={4}
                placeholder="Type your response here or click 'Dictate with Web Speech' to speak, edit, and submit..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  {textInput.length} characters
                </span>
                <button
                  type="submit"
                  disabled={!textInput.trim() || !isConnected || isEvaluating}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Answer</span>
                </button>
              </div>
            </form>
          </div>

          {/* Settings & Voice Toggle */}
          <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bot className="w-4 h-4 text-emerald-400" />
              <span>Interviewer Voice Playback</span>
            </div>
            <button
              onClick={() => setIsSpeechSynthEnabled(!isSpeechSynthEnabled)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                isSpeechSynthEnabled
                  ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-500'
              }`}
            >
              {isSpeechSynthEnabled ? 'Voice Enabled' : 'Voice Muted'}
            </button>
          </div>
        </div>

        {/* Right Column: Live Conversation Transcript */}
        <div className="lg:col-span-7 flex flex-col bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden h-[540px] shadow-sm">
          {/* Header */}
          <div className="px-5 py-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bot className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-200">
                Synchronized Interview Transcript
              </span>
            </div>
            {isAiAudioPlaying && (
              <span className="text-[11px] font-medium text-emerald-400 flex items-center gap-1">
                <Volume2 className="w-3 h-3 animate-pulse" /> Playing Audio
              </span>
            )}
          </div>

          {/* Transcript Scroll Area */}
          <div
            ref={chatScrollRef}
            className="flex-1 p-5 overflow-y-auto space-y-4 text-xs font-sans"
          >
            {conversation.length === 0 && !candidateInterim && !aiCurrentTokenStream && (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-6">
                <Sparkles className="w-8 h-8 text-slate-700 mb-2" />
                <p>Click "Join Studio" or start speaking to initiate the interview session.</p>
              </div>
            )}

            {conversation.map((turn, idx) => (
              <div
                key={turn.id || idx}
                className={`flex gap-3 ${
                  turn.speaker === 'candidate' ? 'justify-end' : 'justify-start'
                }`}
              >
                {turn.speaker === 'ai' && (
                  <div className="w-7 h-7 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-emerald-400" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                    turn.speaker === 'candidate'
                      ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-none shadow-sm'
                      : 'bg-slate-950 text-slate-200 border border-slate-800 rounded-bl-none'
                  }`}
                >
                  <p>{turn.text}</p>
                  <span className="text-[10px] opacity-60 block mt-1.5 text-right font-mono">
                    {turn.timestamp ? new Date(turn.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>

                {turn.speaker === 'candidate' && (
                  <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-slate-300" />
                  </div>
                )}
              </div>
            ))}

            {/* Live Interim Transcript for Candidate */}
            {candidateInterim && (
              <div className="flex gap-3 justify-end">
                <div className="max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed bg-emerald-950/60 text-emerald-200 border border-emerald-800/80 rounded-br-none italic">
                  <span className="opacity-75">{candidateInterim}</span>
                  <span className="inline-block w-1.5 h-3 ml-1 bg-emerald-400 animate-pulse" />
                </div>
              </div>
            )}

            {/* Live Streaming Tokens for AI */}
            {aiCurrentTokenStream && (
              <div className="flex gap-3 justify-start">
                <div className="w-7 h-7 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed bg-slate-950 text-slate-200 border border-slate-800 rounded-bl-none">
                  <span>{aiCurrentTokenStream}</span>
                  <span className="inline-block w-1.5 h-3 ml-1 bg-emerald-400 animate-pulse" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
