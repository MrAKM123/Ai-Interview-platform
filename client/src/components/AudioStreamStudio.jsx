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
} from 'lucide-react';

export default function AudioStreamStudio({ onOpenReport }) {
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

  const [sessionToken, setSessionToken] = useState('demo-session-room-101');
  const [role, setRole] = useState('Senior Full-Stack Engineer');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [textInput, setTextInput] = useState('');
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
    streamError,
    metrics,
    startRecording,
    stopRecording,
    toggleMute,
  } = useAudioStream({
    sessionToken,
    timeslice: 250,
  });

  // Auto scroll transcript
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [conversation, aiCurrentTokenStream, candidateInterim]);

  // Socket Event Subscriptions
  useEffect(() => {
    const handleInitialGreeting = ({ greeting, role: assignedRole }) => {
      addConversationTurn({
        speaker: 'ai',
        text: greeting,
      });
      addLog(`AI Interviewer Alex joined for role: ${assignedRole}`, 'success');
    };

    const handleTurnStateChange = ({ state }) => {
      setTurnState(state);
      addLog(`Turn state: ${state}`, 'info');

      if (state === 'USER_SPEAKING') {
        stopAiAudio();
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
    };

    const handleAiAudioChunk = (audioChunk) => {
      enqueueAudioChunk(audioChunk);
    };

    const handleInterviewEvaluating = (data) => {
      setIsEvaluating(true);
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
  ]);

  const handleJoinSession = () => {
    if (!isConnected) return;
    unlockAudioContext();
    socket.emit('join_session', {
      sessionToken,
      role,
      candidateId: 'cand_demo_01',
    });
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
      startRecording();
      addLog('Microphone streaming live (Deepgram STT & VAD active)', 'info');
    }
  };

  const handleEndInterview = () => {
    if (!isConnected) return;
    if (isRecording) {
      stopRecording();
    }
    stopAiAudio();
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
          label: 'Groq Llama 3.3 Reasoning...',
          className: 'bg-purple-950/80 text-purple-300 border-purple-700 animate-pulse',
        };
      case 'AI_SPEAKING':
        return {
          label: 'AI Interviewer Speaking (Aura TTS)',
          className: 'bg-teal-950/80 text-teal-300 border-teal-700',
        };
      default:
        return {
          label: 'Listening for Candidate Voice',
          className: 'bg-slate-800/80 text-slate-300 border-slate-700',
        };
    }
  };

  const stateBadge = getTurnStateBadge();

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-ping" />
            <h2 className="text-lg font-bold text-white tracking-wide">
              Live AI Interview Pipeline (Phase 3 & 4)
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-Time Speech $\rightarrow$ Groq LLM $\rightarrow$ Automated Post-Interview Scorecard
          </p>
        </div>

        {/* Turn State Badge & Action Buttons */}
        <div className="flex items-center space-x-3">
          <div
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 border ${stateBadge.className}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {stateBadge.label}
          </div>

          <button
            onClick={handleJoinSession}
            disabled={!isConnected || isEvaluating}
            className="text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-slate-950 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            Join Room
          </button>

          <button
            onClick={handleEndInterview}
            disabled={!isConnected || isEvaluating}
            className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            {isEvaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileCheck className="w-3.5 h-3.5" />}
            End & Score
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Left: Audio Controls & Visualizer */}
        <div className="lg:col-span-5 space-y-5">
          {/* Live Mic Visualizer */}
          <div className="bg-slate-950/90 rounded-xl p-5 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
                <Volume2 className="w-4 h-4 text-teal-400" />
                <span>Microphone Level</span>
              </div>
              <span className="text-xs font-mono text-teal-400 font-bold">
                {audioLevel}%
              </span>
            </div>

            {/* Audio Level Bar */}
            <div className="w-full bg-slate-900 rounded-full h-3 p-0.5 overflow-hidden border border-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  audioLevel > 75
                    ? 'bg-gradient-to-r from-teal-400 via-amber-400 to-rose-500'
                    : 'bg-gradient-to-r from-teal-500 to-emerald-400'
                }`}
                style={{ width: `${Math.max(4, audioLevel)}%` }}
              />
            </div>

            {/* Visualizer Wave Bars */}
            <div className="flex items-end justify-between h-9 px-1 gap-1">
              {[...Array(20)].map((_, i) => {
                const dynamicHeight = isRecording && !isMuted
                  ? Math.max(10, Math.min(100, audioLevel * (0.4 + Math.sin(i + Date.now() / 200) * 0.6)))
                  : 8;
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-sm transition-all duration-100 ${
                      isRecording && !isMuted
                        ? 'bg-teal-400/80 shadow-[0_0_4px_rgba(45,212,191,0.5)]'
                        : 'bg-slate-800'
                    }`}
                    style={{ height: `${dynamicHeight}%` }}
                  />
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleToggleStream}
              disabled={!isConnected || isEvaluating}
              className={`flex-1 py-3 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-50 ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 text-slate-950'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" /> Stop Voice Stream
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" /> Start Speaking to AI
                </>
              )}
            </button>

            {isRecording && (
              <button
                onClick={toggleMute}
                className={`py-3 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors ${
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

          {/* Session Configurations */}
          <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800 space-y-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Interview Role:</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={isRecording || isEvaluating}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-200 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Session Room Token:</label>
              <input
                type="text"
                value={sessionToken}
                onChange={(e) => setSessionToken(e.target.value)}
                disabled={isRecording || isEvaluating}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-200 font-mono focus:border-teal-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Transcript & AI Dialogue */}
        <div className="lg:col-span-7 flex flex-col bg-slate-950/80 rounded-xl border border-slate-800 overflow-hidden h-[420px]">
          <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bot className="w-4 h-4 text-teal-400" />
              <span className="text-xs font-semibold text-slate-200">
                Live AI Conversation Transcript
              </span>
            </div>
            {isAiAudioPlaying && (
              <span className="text-[11px] font-medium text-teal-400 flex items-center gap-1">
                <Volume2 className="w-3 h-3 animate-pulse" /> Playing Audio
              </span>
            )}
          </div>

          {/* Transcript Scroll Area */}
          <div
            ref={chatScrollRef}
            className="flex-1 p-4 overflow-y-auto space-y-4 text-xs font-sans"
          >
            {conversation.length === 0 && !candidateInterim && !aiCurrentTokenStream && (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-6">
                <Sparkles className="w-8 h-8 text-slate-700 mb-2" />
                <p>Click "Join Room" or "Start Speaking to AI" to start your interview.</p>
              </div>
            )}

            {conversation.map((turn) => (
              <div
                key={turn.id}
                className={`flex gap-3 ${
                  turn.speaker === 'candidate' ? 'justify-end' : 'justify-start'
                }`}
              >
                {turn.speaker === 'ai' && (
                  <div className="w-7 h-7 rounded-lg bg-teal-950 border border-teal-800 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-teal-400" />
                  </div>
                )}

                <div
                  className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed ${
                    turn.speaker === 'candidate'
                      ? 'bg-teal-600 text-slate-950 font-medium rounded-br-none shadow-md'
                      : 'bg-slate-900 text-slate-200 border border-slate-800 rounded-bl-none'
                  }`}
                >
                  <p>{turn.text}</p>
                  <span className="text-[10px] opacity-60 block mt-1 text-right">
                    {turn.timestamp}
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
                <div className="max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed bg-teal-950/60 text-teal-200 border border-teal-800/80 rounded-br-none italic">
                  <span className="opacity-75">{candidateInterim}</span>
                  <span className="inline-block w-1.5 h-3 ml-1 bg-teal-400 animate-pulse" />
                </div>
              </div>
            )}

            {/* Live Streaming Tokens for AI */}
            {aiCurrentTokenStream && (
              <div className="flex gap-3 justify-start">
                <div className="w-7 h-7 rounded-lg bg-teal-950 border border-teal-800 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-teal-400" />
                </div>
                <div className="max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed bg-slate-900 text-slate-200 border border-slate-800 rounded-bl-none">
                  <span>{aiCurrentTokenStream}</span>
                  <span className="inline-block w-1.5 h-3 ml-1 bg-teal-400 animate-pulse" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
