import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAudioStream } from '../hooks/useAudioStream';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { socket } from '../services/socket';
import { useAppStore } from '../store/useAppStore';
import { useAuth } from '../context/AuthContext';
import {
  Mic,
  Square,
  Volume2,
  VolumeX,
  Bot,
  User,
  Clock,
  Send,
  Loader2,
  FileCheck,
  HelpCircle,
  SkipForward,
} from 'lucide-react';

const STRONG_VOICE_THRESHOLD = 12;
const PAUSE_SUBMIT_MS = 2000;

export default function AudioStreamStudio({
  initialSessionToken = '',
  onOpenReport = null,
}) {
  const { user } = useAuth();
  const {
    isConnected,
    turnState,
    candidateInterim,
    aiCurrentTokenStream,
    conversation,
    setConnection,
    setTurnState,
    setCandidateInterim,
    appendAiToken,
    clearAiTokenStream,
    addConversationTurn,
    resetSession,
    addLog,
  } = useAppStore();

  const [sessionToken, setSessionToken] = useState(
    initialSessionToken || 'demo-session-room-101'
  );
  const [role, setRole] = useState(user?.targetRole || 'Senior Full-Stack Engineer');
  const [sessionMeta, setSessionMeta] = useState({
    interviewType: '',
    interactionMode: 'audio',
    difficulty: '',
  });
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [hasJoined, setHasJoined] = useState(false);

  const [configuredQuestions, setConfiguredQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [showKeyPoints, setShowKeyPoints] = useState(false);

  const [timeLeft, setTimeLeft] = useState(30 * 60);
  const [timerActive, setTimerActive] = useState(false);

  const [isSpeechSynthEnabled, setIsSpeechSynthEnabled] = useState(true);
  const [autoVoiceEnabled, setAutoVoiceEnabled] = useState(true);
  const [isDictating, setIsDictating] = useState(false);
  const [serverSttActive, setServerSttActive] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');

  const isSpeechSynthEnabledRef = useRef(true);
  const autoVoiceEnabledRef = useRef(true);
  const serverSttActiveRef = useRef(false);
  const isEvaluatingRef = useRef(false);
  const isMutedRef = useRef(false);
  const turnStateRef = useRef(turnState);
  const isAiSpeakingRef = useRef(false);

  const recognitionRef = useRef(null);
  const voiceRecognitionRef = useRef(null);
  const isVoiceLoopActiveRef = useRef(false);
  const recognitionGenRef = useRef(0);
  const voiceFinalBufferRef = useRef('');
  const voiceInterimRef = useRef('');
  const voiceSilenceTimerRef = useRef(null);
  const speechSafetyTimerRef = useRef(null);
  const speechWatchdogTimerRef = useRef(null);

  const chatScrollRef = useRef(null);
  const joinedTokenRef = useRef('');

  useEffect(() => {
    isSpeechSynthEnabledRef.current = isSpeechSynthEnabled;
  }, [isSpeechSynthEnabled]);

  useEffect(() => {
    autoVoiceEnabledRef.current = autoVoiceEnabled;
  }, [autoVoiceEnabled]);

  useEffect(() => {
    isEvaluatingRef.current = isEvaluating;
  }, [isEvaluating]);

  useEffect(() => {
    turnStateRef.current = turnState;
  }, [turnState]);

  const {
    isPlaying: isAiAudioPlaying,
    enqueueAudioChunk,
    stopAll: stopAiAudio,
    unlockAudioContext,
  } = useAudioPlayer();

  const clearSilenceTimer = useCallback(() => {
    if (voiceSilenceTimerRef.current) {
      clearTimeout(voiceSilenceTimerRef.current);
      voiceSilenceTimerRef.current = null;
    }
  }, []);

  const stopSpeechRecognitionOnly = useCallback(() => {
    isVoiceLoopActiveRef.current = false;
    recognitionGenRef.current += 1;
    clearSilenceTimer();
    if (voiceRecognitionRef.current) {
      try {
        voiceRecognitionRef.current.onresult = null;
        voiceRecognitionRef.current.onerror = null;
        voiceRecognitionRef.current.onend = null;
        voiceRecognitionRef.current.stop();
      } catch {}
      voiceRecognitionRef.current = null;
    }
  }, [clearSilenceTimer]);

  const commitBrowserVoiceTurn = useCallback(() => {
    stopSpeechRecognitionOnly();

    const text = [voiceFinalBufferRef.current, voiceInterimRef.current]
      .filter(Boolean)
      .join(' ')
      .trim();

    voiceFinalBufferRef.current = '';
    voiceInterimRef.current = '';
    setCandidateInterim('');

    if (text && socket.connected && turnStateRef.current !== 'INTERVIEW_ENDED' && !isEvaluatingRef.current) {
      socket.emit('candidate_text_answer', { text });
    }
  }, [stopSpeechRecognitionOnly, setCandidateInterim]);

  const scheduleSilenceSubmit = useCallback(() => {
    clearSilenceTimer();
    const hasSpokenWords = Boolean(
      voiceFinalBufferRef.current.trim() || voiceInterimRef.current.trim()
    );
    if (!hasSpokenWords) return;

    setTurnState('USER_PAUSED');
    voiceSilenceTimerRef.current = setTimeout(() => {
      commitBrowserVoiceTurn();
    }, PAUSE_SUBMIT_MS);
  }, [clearSilenceTimer, commitBrowserVoiceTurn, setTurnState]);

  const handleMicLevel = useCallback(
    (level) => {
      if (
        !isVoiceLoopActiveRef.current ||
        isMutedRef.current ||
        isAiSpeakingRef.current ||
        turnStateRef.current === 'AI_THINKING' ||
        turnStateRef.current === 'INTERVIEW_ENDED'
      ) {
        return;
      }

      if (level >= STRONG_VOICE_THRESHOLD) {
        // Strong voice active: postpone 2s silence submission while user is actively speaking
        const hasPendingWords = Boolean(
          voiceFinalBufferRef.current.trim() || voiceInterimRef.current.trim()
        );
        if (hasPendingWords) {
          setTurnState('USER_SPEAKING');
          scheduleSilenceSubmit();
        }
      }
    },
    [scheduleSilenceSubmit, setTurnState]
  );

  const {
    isRecording,
    isMuted,
    audioLevel,
    streamError,
    startRecording,
    stopRecording,
    toggleMute,
  } = useAudioStream({
    sessionToken,
    timeslice: 250,
    streamToServer: serverSttActive,
    onLevel: handleMicLevel,
  });

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const startBrowserVoiceRecognition = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceNotice(
        'Live voice transcription is unavailable in this browser. Type your answer below or use Chrome/Edge/Safari.'
      );
      return;
    }

    stopSpeechRecognitionOnly();
    setVoiceNotice('');
    isVoiceLoopActiveRef.current = true;
    voiceFinalBufferRef.current = '';
    voiceInterimRef.current = '';
    const currentGen = ++recognitionGenRef.current;

    const launch = () => {
      if (!isVoiceLoopActiveRef.current || recognitionGenRef.current !== currentGen) return;

      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
          if (
            recognitionGenRef.current !== currentGen ||
            isMutedRef.current ||
            isAiSpeakingRef.current ||
            turnStateRef.current === 'AI_THINKING' ||
            turnStateRef.current === 'INTERVIEW_ENDED'
          ) {
            return;
          }

          let finalDelta = '';
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const phrase = event.results[i][0]?.transcript || '';
            if (event.results[i].isFinal) {
              finalDelta += (finalDelta ? ' ' : '') + phrase.trim();
            } else {
              interim += phrase;
            }
          }

          if (finalDelta) {
            voiceFinalBufferRef.current = [voiceFinalBufferRef.current, finalDelta]
              .filter(Boolean)
              .join(' ')
              .trim();
          }
          voiceInterimRef.current = interim.trim();

          const combined = [voiceFinalBufferRef.current, voiceInterimRef.current]
            .filter(Boolean)
            .join(' ')
            .trim();

          if (combined) {
            setCandidateInterim(combined);
            setTurnState('USER_SPEAKING');
            scheduleSilenceSubmit();
          }
        };

        recognition.onerror = (event) => {
          if (recognitionGenRef.current !== currentGen) return;
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            isVoiceLoopActiveRef.current = false;
            setVoiceNotice('Microphone speech permission was blocked. You can still type your answer below.');
          } else if (event.error === 'audio-capture') {
            isVoiceLoopActiveRef.current = false;
            setVoiceNotice('Could not capture microphone audio. Check your input device or type your answer.');
          } else if (event.error === 'network') {
            isVoiceLoopActiveRef.current = false;
            setVoiceNotice('Browser speech service is unreachable (network error). Use Chrome/Safari or type below.');
          }
        };

        recognition.onend = () => {
          if (isVoiceLoopActiveRef.current && recognitionGenRef.current === currentGen) {
            setTimeout(() => {
              if (isVoiceLoopActiveRef.current && recognitionGenRef.current === currentGen) {
                launch();
              }
            }, 200);
          }
        };

        voiceRecognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.warn('[VoiceRecognition Note]', err.message);
      }
    };

    launch();
  }, [stopSpeechRecognitionOnly, setCandidateInterim, setTurnState, scheduleSilenceSubmit]);

  const startVoiceCapture = useCallback(async () => {
    if (!socket.connected || turnStateRef.current === 'INTERVIEW_ENDED' || isEvaluatingRef.current) {
      return;
    }
    const started = await startRecording();
    if (started && !serverSttActiveRef.current) {
      startBrowserVoiceRecognition();
    }
  }, [startRecording, startBrowserVoiceRecognition]);

  const stopVoiceCapture = useCallback(
    (flushPending = false) => {
      if (flushPending) {
        commitBrowserVoiceTurn();
      } else {
        stopSpeechRecognitionOnly();
      }
      stopRecording();
    },
    [commitBrowserVoiceTurn, stopSpeechRecognitionOnly, stopRecording]
  );

  // Speak AI prompt and automatically open mic once AI finishes speaking
  const speakText = useCallback(
    (text, onSpeechFinished = null) => {
      if (speechSafetyTimerRef.current) {
        clearTimeout(speechSafetyTimerRef.current);
        speechSafetyTimerRef.current = null;
      }
      if (speechWatchdogTimerRef.current) {
        clearTimeout(speechWatchdogTimerRef.current);
        speechWatchdogTimerRef.current = null;
      }

      // Pause voice capture while AI speaks so mic doesn't hear speaker output
      stopSpeechRecognitionOnly();

      const finish = (() => {
        let called = false;
        return () => {
          if (called) return;
          called = true;
          isAiSpeakingRef.current = false;
          if (speechSafetyTimerRef.current) {
            clearTimeout(speechSafetyTimerRef.current);
            speechSafetyTimerRef.current = null;
          }
          if (speechWatchdogTimerRef.current) {
            clearTimeout(speechWatchdogTimerRef.current);
            speechWatchdogTimerRef.current = null;
          }
          if (onSpeechFinished) onSpeechFinished();
        };
      })();

      if (
        !isSpeechSynthEnabledRef.current ||
        typeof window === 'undefined' ||
        !window.speechSynthesis ||
        !text
      ) {
        finish();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        isAiSpeakingRef.current = true;
        setTurnState('AI_SPEAKING');

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const naturalVoice =
          voices.find(
            (v) =>
              v.lang === 'en-IN' ||
              v.name.includes('Rishi') ||
              v.name.includes('Veena') ||
              v.name.includes('Neerja') ||
              v.name.includes('Prabhat')
          ) ||
          voices.find(
            (v) =>
              v.lang.startsWith('en') &&
              (v.name.includes('Natural') || v.name.includes('Google'))
          );
        if (naturalVoice) utterance.voice = naturalVoice;

        utterance.onend = () => {
          setTurnState('WAITING_FOR_USER');
          finish();
        };
        utterance.onerror = () => {
          setTurnState('WAITING_FOR_USER');
          finish();
        };

        window.speechSynthesis.speak(utterance);

        // If browser autoplay blocked speechSynthesis, don't hang waiting for onend
        speechSafetyTimerRef.current = setTimeout(() => {
          if (
            typeof window !== 'undefined' &&
            window.speechSynthesis &&
            !window.speechSynthesis.speaking &&
            !window.speechSynthesis.pending
          ) {
            setTurnState('WAITING_FOR_USER');
            finish();
          }
        }, 650);

        // Safety watchdog in case Chrome drops onend on long utterances
        const maxDurationMs = Math.min(45000, Math.max(5000, text.length * 85));
        speechWatchdogTimerRef.current = setTimeout(() => {
          if (isAiSpeakingRef.current) {
            try {
              window.speechSynthesis.cancel();
            } catch {}
            setTurnState('WAITING_FOR_USER');
            finish();
          }
        }, maxDurationMs);
      } catch {
        setTurnState('WAITING_FOR_USER');
        finish();
      }
    },
    [stopSpeechRecognitionOnly, setTurnState]
  );

  const speakTextRef = useRef(speakText);
  const startVoiceCaptureRef = useRef(startVoiceCapture);
  const stopVoiceCaptureRef = useRef(stopVoiceCapture);
  const stopSpeechRecognitionOnlyRef = useRef(stopSpeechRecognitionOnly);

  useEffect(() => {
    speakTextRef.current = speakText;
  }, [speakText]);

  useEffect(() => {
    startVoiceCaptureRef.current = startVoiceCapture;
  }, [startVoiceCapture]);

  useEffect(() => {
    stopVoiceCaptureRef.current = stopVoiceCapture;
  }, [stopVoiceCapture]);

  useEffect(() => {
    stopSpeechRecognitionOnlyRef.current = stopSpeechRecognitionOnly;
  }, [stopSpeechRecognitionOnly]);

  useEffect(() => {
    return () => {
      stopSpeechRecognitionOnlyRef.current();
      if (speechSafetyTimerRef.current) clearTimeout(speechSafetyTimerRef.current);
      if (speechWatchdogTimerRef.current) clearTimeout(speechWatchdogTimerRef.current);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Connect Socket.io lifecycle
  useEffect(() => {
    const handleConnect = () => {
      setConnection(true, socket.id);
      addLog(`Connected (${socket.id})`, 'success');
    };

    const handleDisconnect = (reason) => {
      setConnection(false, null);
      addLog(`Disconnected: ${reason}`, 'warning');
    };

    const handleConnectError = (err) => {
      setConnection(false, null);
      addLog(`Connection error: ${err.message}`, 'error');
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    if (socket.connected) {
      setConnection(true, socket.id);
    } else {
      socket.connect();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
    };
  }, [setConnection, addLog]);

  // Reset session state only when initialSessionToken changes
  useEffect(() => {
    const targetToken = initialSessionToken || 'demo-session-room-101';
    setSessionToken(targetToken);
    setHasJoined(false);
    joinedTokenRef.current = '';
    setConfiguredQuestions([]);
    setCurrentQuestionIndex(0);
    setCurrentQuestion(null);
    setShowKeyPoints(false);
    setTimeLeft(30 * 60);
    setTimerActive(false);
    setSessionMeta({ interviewType: '', interactionMode: 'audio', difficulty: '' });
    stopVoiceCaptureRef.current(false);
    resetSession();
  }, [initialSessionToken, resetSession]);

  // Auto-scroll transcript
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

  const toggleDictation = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech dictation is not supported in this browser. Please use Chrome or type your answer.');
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

        recognition.onerror = () => setIsDictating(false);
        recognition.onend = () => setIsDictating(false);

        recognition.start();
        recognitionRef.current = recognition;
        setIsDictating(true);
      } catch {
        setIsDictating(false);
      }
    }
  };

  useEffect(() => {
    const resumeMicAfterQuestion = () => {
      if (
        autoVoiceEnabledRef.current &&
        turnStateRef.current !== 'INTERVIEW_ENDED' &&
        !isEvaluatingRef.current
      ) {
        startVoiceCaptureRef.current();
      }
    };

    const handleInitialGreeting = ({ greeting, role: assignedRole, interactionMode }) => {
      if (interactionMode === 'text') {
        autoVoiceEnabledRef.current = false;
        isSpeechSynthEnabledRef.current = false;
        setAutoVoiceEnabled(false);
        setIsSpeechSynthEnabled(false);
      }
      addConversationTurn({ speaker: 'ai', text: greeting });
      addLog(`Interviewer joined (${assignedRole})`, 'success');
      speakTextRef.current(greeting, resumeMicAfterQuestion);
    };

    const handleTurnStateChange = ({ state }) => {
      setTurnState(state);
      if (state === 'USER_SPEAKING') {
        stopAiAudio();
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      }
    };

    const handleCandidateInterim = ({ interimText }) => setCandidateInterim(interimText);
    const handleCandidateFinal = ({ text }) => setCandidateInterim(text);
    const handleCandidateCommitted = ({ text }) => {
      setCandidateInterim('');
      addConversationTurn({ speaker: 'candidate', text });
    };

    const handleAiResponseStart = () => {
      stopSpeechRecognitionOnlyRef.current();
      clearAiTokenStream();
    };
    const handleAiToken = ({ token }) => appendAiToken(token);
    const handleAiResponseComplete = ({ fullText, latencyMs }) => {
      addConversationTurn({ speaker: 'ai', text: fullText });
      clearAiTokenStream();
      addLog(`Response ready (${latencyMs}ms)`, 'success');
      speakTextRef.current(fullText, resumeMicAfterQuestion);
    };

    const handleAiAudioChunk = (audioChunk) => enqueueAudioChunk(audioChunk);

    const handleSessionReady = (data) => {
      if (data.role) setRole(data.role);
      if (data.configuredQuestions) setConfiguredQuestions(data.configuredQuestions);
      if (typeof data.currentQuestionIndex === 'number') {
        setCurrentQuestionIndex(data.currentQuestionIndex);
      }
      if (data.currentQuestion) setCurrentQuestion(data.currentQuestion);
      if (typeof data.durationMinutes === 'number' && data.durationMinutes > 0) {
        setTimeLeft(data.durationMinutes * 60);
      }
      const mode = data.interactionMode === 'text' ? 'text' : 'audio';
      setSessionMeta({
        interviewType: data.interviewType || '',
        interactionMode: mode,
        difficulty: data.difficulty || '',
      });
      if (mode === 'text') {
        autoVoiceEnabledRef.current = false;
        isSpeechSynthEnabledRef.current = false;
        setAutoVoiceEnabled(false);
        setIsSpeechSynthEnabled(false);
        stopVoiceCaptureRef.current(false);
      } else {
        autoVoiceEnabledRef.current = true;
        isSpeechSynthEnabledRef.current = true;
        setAutoVoiceEnabled(true);
        setIsSpeechSynthEnabled(true);
      }
      if (typeof data.serverSttActive === 'boolean') {
        setServerSttActive(data.serverSttActive);
        serverSttActiveRef.current = data.serverSttActive;
      }
      setHasJoined(true);
      setTimerActive(true);
    };

    const handleQuestionUpdated = (data) => {
      setCurrentQuestionIndex(data.currentQuestionIndex);
      if (data.currentQuestion) setCurrentQuestion(data.currentQuestion);
    };

    const handleInterviewEvaluating = (data) => {
      setIsEvaluating(true);
      setTimerActive(false);
      addLog(data.message, 'info');
    };

    const handleInterviewEvaluated = (data) => {
      setIsEvaluating(false);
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
  ]);

  useEffect(() => {
    if (isConnected && initialSessionToken && joinedTokenRef.current !== initialSessionToken) {
      joinedTokenRef.current = initialSessionToken;
      socket.emit('join_session', {
        sessionToken: initialSessionToken,
        role,
        candidateId: user?.id || user?._id || 'cand_demo_01',
      });
      setHasJoined(true);
      setTimerActive(true);
    }
  }, [isConnected, initialSessionToken, role, user]);

  const handleJoinSession = () => {
    if (!isConnected) return;
    unlockAudioContext();
    joinedTokenRef.current = sessionToken;
    socket.emit('join_session', {
      sessionToken,
      role,
      candidateId: user?.id || user?._id || 'cand_demo_01',
    });
    setHasJoined(true);
    setTimerActive(true);
  };

  const handleToggleStream = async () => {
    await unlockAudioContext();
    if (isRecording) {
      stopVoiceCapture(true);
    } else {
      if (!isConnected) return;
      if (!hasJoined) handleJoinSession();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        isAiSpeakingRef.current = false;
      }
      await startVoiceCapture();
    }
  };

  const handleSendTextAnswer = (e) => {
    if (e) e.preventDefault();
    const clean = textInput.trim();
    if (!clean || !isConnected) return;

    if (!hasJoined) handleJoinSession();
    stopSpeechRecognitionOnly();
    voiceFinalBufferRef.current = '';
    voiceInterimRef.current = '';
    setCandidateInterim('');

    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsDictating(false);
    }

    socket.emit('candidate_text_answer', { text: clean });
    setTextInput('');
  };

  const handleSkipQuestion = () => {
    if (!isConnected) return;
    stopSpeechRecognitionOnly();
    socket.emit('skip_question');
  };

  const handleEndInterview = () => {
    if (!isConnected) return;

    const pendingVoice = [voiceFinalBufferRef.current, voiceInterimRef.current]
      .filter(Boolean)
      .join(' ')
      .trim();
    const finalAnswer = pendingVoice || textInput.trim();

    voiceFinalBufferRef.current = '';
    voiceInterimRef.current = '';
    setCandidateInterim('');
    setTextInput('');

    stopVoiceCapture(false);
    stopAiAudio();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      isAiSpeakingRef.current = false;
    }

    setIsEvaluating(true);
    socket.emit('end_interview', { finalAnswer });
  };

  const getTurnStateBadge = () => {
    if (turnState === 'INTERVIEW_ENDED' || isEvaluating) {
      return {
        label: isEvaluating ? 'Scoring session...' : 'Ended',
        className: 'bg-blue-50 text-blue-800 border-blue-200',
      };
    }

    switch (turnState) {
      case 'USER_SPEAKING':
        return {
          label: 'Listening...',
          className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'USER_PAUSED':
        return {
          label: 'Sending after 2s pause...',
          className: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'AI_THINKING':
        return {
          label: 'Drafting follow-up...',
          className: 'bg-zinc-100 text-zinc-800 border-zinc-300',
        };
      case 'AI_SPEAKING':
        return {
          label: 'Interviewer speaking',
          className: 'bg-blue-50 text-blue-800 border-blue-200',
        };
      default:
        return {
          label: isRecording ? 'Mic ready — speak anytime' : 'Your turn',
          className: 'bg-[#F7F6F2] text-zinc-700 border-[#E5E2DA]',
        };
    }
  };

  const stateBadge = getTurnStateBadge();
  const totalQ = Math.max(configuredQuestions.length, 1);
  const activeQNumber = currentQuestionIndex + 1;
  const progressPercent = Math.round((activeQNumber / totalQ) * 100);
  const rubricPoints = currentQuestion?.expectedKeyPoints || currentQuestion?.expectedPoints || [];

  return (
    <div className="space-y-5">
      {/* Room Header Bar */}
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                title={isConnected ? 'Connected' : 'Connecting'}
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-600' : 'bg-amber-500 animate-pulse'
                }`}
              />
              <h1 className="text-lg font-bold text-zinc-900 tracking-tight">Interview room</h1>
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-[#F7F6F2] border border-[#E5E2DA] text-zinc-700">
                {role}
              </span>
              {sessionMeta.interviewType && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-[#F7F6F2] border border-[#E5E2DA] text-zinc-600 capitalize">
                  {sessionMeta.interviewType.replace('_', ' ')}
                  {sessionMeta.difficulty ? ` · ${sessionMeta.difficulty}` : ''}
                </span>
              )}
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-zinc-900 text-white">
                {sessionMeta.interactionMode === 'text' ? 'Text mock' : 'Audio mock'}
              </span>
              {!isConnected && (
                <span className="text-xs text-amber-700 font-medium">Connecting...</span>
              )}
            </div>
            <p className="text-xs text-zinc-500">
              {sessionMeta.interactionMode === 'text'
                ? 'Text mock mode — read each question and submit your written answer below.'
                : 'Audio mock mode — microphone starts automatically after Ananya finishes speaking and submits after a 2-second pause.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-[#F7F6F2] border border-[#E5E2DA] text-xs font-mono text-zinc-800 flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
              <span>{formatTimer(timeLeft)}</span>
            </div>

            <div className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${stateBadge.className}`}>
              {stateBadge.label}
            </div>

            {!hasJoined && (
              <button
                type="button"
                onClick={handleJoinSession}
                disabled={!isConnected || isEvaluating}
                className="text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                Start session
              </button>
            )}

            <button
              type="button"
              onClick={handleEndInterview}
              disabled={!isConnected || isEvaluating}
              className="text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 px-3.5 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {isEvaluating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileCheck className="w-3.5 h-3.5" />
              )}
              <span>End & view scorecard</span>
            </button>
          </div>
        </div>

        {configuredQuestions.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#EFECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs text-zinc-600 mb-1.5">
                <span className="font-medium text-zinc-900">
                  Question {activeQNumber} of {totalQ}
                </span>
                <span className="font-mono text-zinc-500 tabular-nums">{progressPercent}%</span>
              </div>
              <div className="w-full bg-[#EFECE6] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-zinc-900 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSkipQuestion}
              disabled={activeQNumber >= totalQ || isEvaluating}
              className="text-xs font-medium text-zinc-700 hover:text-zinc-900 bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#E5E2DA] px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Skip question</span>
            </button>
          </div>
        )}
      </div>

      {/* Active Question Banner */}
      {currentQuestion && (
        <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E5E2DA] text-zinc-800">
                {currentQuestion.topic || currentQuestion.category || 'Technical'}
              </span>
              <span className="text-[11px] font-medium text-zinc-500 capitalize">
                {currentQuestion.difficulty || 'Medium'}
              </span>
            </div>

            {rubricPoints.length > 0 && (
              <button
                type="button"
                onClick={() => setShowKeyPoints(!showKeyPoints)}
                className="text-xs text-zinc-600 hover:text-zinc-900 inline-flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showKeyPoints ? 'Hide key points' : 'Show key points'}</span>
              </button>
            )}
          </div>

          <p className="text-sm sm:text-base font-semibold text-zinc-900 leading-relaxed">
            {currentQuestion.questionText || currentQuestion}
          </p>

          {showKeyPoints && rubricPoints.length > 0 && (
            <div className="mt-3 pt-3 border-t border-[#EFECE6] text-xs text-zinc-600 bg-[#FAF9F6] p-3 rounded-lg">
              <span className="font-semibold text-zinc-800 block mb-1">Key points to cover:</span>
              <ul className="list-disc list-inside space-y-0.5">
                {rubricPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Main Split: Controls & Transcript */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Mic Panel (shown in Audio Mock mode, or if user starts recording) */}
          {(sessionMeta.interactionMode !== 'text' || isRecording) && (
          <div className="bg-white rounded-xl p-5 border border-[#E5E2DA] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-zinc-500" />
                <span>Microphone input</span>
              </span>
              <span className="text-xs font-mono text-zinc-600 tabular-nums">
                {audioLevel}% {audioLevel >= STRONG_VOICE_THRESHOLD ? '· Voice' : ''}
              </span>
            </div>

            <div className="w-full bg-[#EFECE6] rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  audioLevel >= STRONG_VOICE_THRESHOLD ? 'bg-emerald-700' : 'bg-zinc-400'
                }`}
                style={{ width: `${Math.max(3, audioLevel)}%` }}
              />
            </div>

            <div className="flex items-end justify-between h-8 px-0.5 gap-1">
              {[...Array(20)].map((_, i) => {
                const dynamicHeight =
                  isRecording && !isMuted
                    ? Math.max(12, Math.min(100, audioLevel * (0.45 + Math.sin(i + Date.now() / 200) * 0.55)))
                    : 10;
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-sm transition-all duration-100 ${
                      isRecording && !isMuted
                        ? audioLevel >= STRONG_VOICE_THRESHOLD
                          ? 'bg-emerald-700'
                          : 'bg-zinc-700'
                        : 'bg-[#E5E2DA]'
                    }`}
                    style={{ height: `${dynamicHeight}%` }}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleStream}
                disabled={!isConnected || isEvaluating}
                className={`flex-1 py-2.5 px-3 rounded-lg font-medium text-xs inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                  isRecording
                    ? 'bg-rose-700 hover:bg-rose-800 text-white'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" /> Send & stop mic
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" /> Start voice manually
                  </>
                )}
              </button>

              {isRecording && (
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
                    isMuted
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white hover:bg-[#F7F6F2] text-zinc-800 border-zinc-300'
                  }`}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {isMuted ? 'Unmute' : 'Mute'}
                </button>
              )}
            </div>

            {(streamError || voiceNotice) && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {streamError || voiceNotice}
              </p>
            )}

            {isRecording && !voiceNotice && (
              <p className="text-[11px] text-zinc-500">
                Hands-free listening active — speak clearly and pause for 2 seconds to auto-submit.
              </p>
            )}
          </div>
          )}

          {/* Written / Dictated Response */}
          <div className="bg-white rounded-xl p-5 border border-[#E5E2DA] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="answer-composer" className="text-xs font-semibold text-zinc-900">
                {sessionMeta.interactionMode === 'text' ? 'Your written answer' : 'Type answer (optional)'}
              </label>
              <button
                type="button"
                onClick={toggleDictation}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 border transition-colors ${
                  isDictating
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-[#F7F6F2] border-[#E5E2DA] text-zinc-700 hover:text-zinc-900'
                }`}
              >
                <Mic className="w-3 h-3" />
                <span>{isDictating ? 'Stop dictation' : 'Dictate'}</span>
              </button>
            </div>

            <form onSubmit={handleSendTextAnswer} className="space-y-3">
              <textarea
                id="answer-composer"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleSendTextAnswer();
                  }
                }}
                rows={sessionMeta.interactionMode === 'text' ? 8 : 4}
                placeholder="Type your response or press Cmd/Ctrl+Enter to send..."
                className="w-full bg-white border border-zinc-300 rounded-lg p-3 text-sm text-zinc-900 placeholder-zinc-400 focus-visible:border-zinc-900 outline-none resize-y"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-zinc-500 tabular-nums">
                  {textInput.length} chars
                </span>
                <button
                  type="submit"
                  disabled={!textInput.trim() || !isConnected || isEvaluating}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send answer</span>
                </button>
              </div>
            </form>
          </div>

          {/* Voice Automation & Playback Preferences */}
          <div className="bg-white rounded-xl px-4 py-3 border border-[#E5E2DA] text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-zinc-700 font-medium">Auto-start mic after question</span>
              <button
                type="button"
                aria-pressed={autoVoiceEnabled}
                onClick={() => setAutoVoiceEnabled((prev) => !prev)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  autoVoiceEnabled
                    ? 'bg-zinc-900 border-zinc-900 text-white'
                    : 'bg-[#F7F6F2] border-[#E5E2DA] text-zinc-600'
                }`}
              >
                {autoVoiceEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#EFECE6]">
              <span className="text-zinc-700 font-medium">Read interviewer questions aloud</span>
              <button
                type="button"
                aria-pressed={isSpeechSynthEnabled}
                onClick={() => setIsSpeechSynthEnabled(!isSpeechSynthEnabled)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  isSpeechSynthEnabled
                    ? 'bg-zinc-900 border-zinc-900 text-white'
                    : 'bg-[#F7F6F2] border-[#E5E2DA] text-zinc-600'
                }`}
              >
                {isSpeechSynthEnabled ? 'On' : 'Muted'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Transcript */}
        <div className="lg:col-span-7 flex flex-col bg-white rounded-xl border border-[#E5E2DA] overflow-hidden h-[560px]">
          <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E5E2DA] flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-900">Transcript</span>
            {isAiAudioPlaying && (
              <span className="text-[11px] font-medium text-blue-700 inline-flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5" /> Speaking
              </span>
            )}
          </div>

          <div
            ref={chatScrollRef}
            className="flex-1 p-5 overflow-y-auto space-y-4 text-sm"
          >
            {conversation.length === 0 && !candidateInterim && !aiCurrentTokenStream && (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-center px-6 text-xs">
                <p>Click “Start session” above to begin the interview.</p>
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
                  <div className="w-7 h-7 rounded-full bg-[#EFECE6] border border-[#E5E2DA] flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5 text-zinc-700" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                    turn.speaker === 'candidate'
                      ? 'bg-zinc-900 text-white rounded-br-sm'
                      : 'bg-[#F7F6F2] text-zinc-900 border border-[#E5E2DA] rounded-bl-sm'
                  }`}
                >
                  <p>{turn.text}</p>
                  <span
                    className={`text-[10px] block mt-1.5 text-right font-mono ${
                      turn.speaker === 'candidate' ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    {turn.timestamp
                      ? new Date(turn.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''}
                  </span>
                </div>

                {turn.speaker === 'candidate' && (
                  <div className="w-7 h-7 rounded-full bg-zinc-900 flex items-center justify-center shrink-0">
                    <User className="w-3.5 h-3.5 text-white" />
                  </div>
                )}
              </div>
            ))}

            {candidateInterim && (
              <div className="flex gap-3 justify-end">
                <div className="max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm bg-zinc-100 text-zinc-700 border border-[#E5E2DA] rounded-br-sm italic">
                  {candidateInterim}
                </div>
              </div>
            )}

            {aiCurrentTokenStream && (
              <div className="flex gap-3 justify-start">
                <div className="w-7 h-7 rounded-full bg-[#EFECE6] border border-[#E5E2DA] flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5 text-zinc-700" />
                </div>
                <div className="max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm bg-[#F7F6F2] text-zinc-900 border border-[#E5E2DA] rounded-bl-sm">
                  {aiCurrentTokenStream}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
