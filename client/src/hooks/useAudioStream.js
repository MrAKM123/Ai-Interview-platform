import { useState, useRef, useCallback, useEffect } from 'react';
import { socket } from '../services/socket';

/**
 * useAudioStream - High-performance, low-latency audio capture and streaming hook
 * 
 * Features:
 * - Direct MediaStream microphone acquisition with AEC, NS, and AGC
 * - AudioContext AnalyserNode for zero-overhead real-time volume level meter
 * - MediaRecorder slicing (250ms chunks) streaming Opus/WebM audio directly via Socket.io
 * - Audio state management (recording, muted, error, metrics)
 */
export function useAudioStream({
  sessionToken = 'default-session',
  timeslice = 250, // 250ms buffer slices for conversational responsiveness
  streamToServer = false,
  onChunkSent = null,
  onLevel = null,
} = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0); // 0 to 100
  const [streamError, setStreamError] = useState(null);
  const [metrics, setMetrics] = useState({
    chunksSent: 0,
    totalBytes: 0,
    startTime: null,
    durationSeconds: 0,
  });

  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const chunkIndexRef = useRef(0);
  const timerIntervalRef = useRef(null);
  const onLevelRef = useRef(onLevel);

  useEffect(() => {
    onLevelRef.current = onLevel;
  }, [onLevel]);

  // Supported MIME type detection (prefers audio/webm;codecs=opus)
  const getSupportedMimeType = () => {
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];
    for (const type of types) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  };

  // Audio level visualizer loop
  const startLevelMeter = (stream) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.fftSize);

      const updateMeter = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(dataArray);

        // RMS loudness calculation (much more accurate for speech vs background noise)
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const sample = (dataArray[i] - 128) / 128;
          sumSq += sample * sample;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        const normalized = Math.min(100, Math.round(rms * 260));
        setAudioLevel(normalized);
        if (onLevelRef.current) {
          onLevelRef.current(normalized);
        }

        animFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (err) {
      console.warn('[AudioContext] Level meter could not be started:', err);
    }
  };

  const stopLevelMeter = () => {
    analyserRef.current = null;
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  };

  // Start Audio Recording & Streaming
  const startRecording = useCallback(async () => {
    if (mediaStreamRef.current) {
      return true;
    }
    setStreamError(null);
    chunkIndexRef.current = 0;

    try {
      // 1. Request microphone permissions with voice optimization constraints
      const audioConstraints = streamToServer
        ? {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          }
        : {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          };

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audioConstraints,
        video: false,
      });

      mediaStreamRef.current = stream;

      // Start volume level visualization
      startLevelMeter(stream);

      const startTime = Date.now();
      setMetrics({
        chunksSent: 0,
        totalBytes: 0,
        startTime,
        durationSeconds: 0,
      });

      if (streamToServer) {
        // 2. Configure MediaRecorder only when server STT (Deepgram) is active
        const mimeType = getSupportedMimeType();
        const recorderOptions = mimeType ? { mimeType } : undefined;
        const mediaRecorder = new MediaRecorder(stream, recorderOptions);
        mediaRecorderRef.current = mediaRecorder;

        const selectedMime = mediaRecorder.mimeType || 'audio/webm';

        socket.emit('audio_stream_start', {
          sessionToken,
          mimeType: selectedMime,
          sampleRate: 16000,
          timestamp: Date.now(),
        });

        mediaRecorder.ondataavailable = async (event) => {
          if (event.data && event.data.size > 0 && socket.connected) {
            const buffer = await event.data.arrayBuffer();
            const chunkIndex = chunkIndexRef.current++;

            socket.emit('audio_chunk', {
              sessionToken,
              chunkIndex,
              data: buffer,
              size: event.data.size,
              timestamp: Date.now(),
            });

            setMetrics((prev) => ({
              ...prev,
              chunksSent: prev.chunksSent + 1,
              totalBytes: prev.totalBytes + event.data.size,
            }));

            if (onChunkSent) {
              onChunkSent({
                chunkIndex,
                size: event.data.size,
                timestamp: Date.now(),
              });
            }
          }
        };

        mediaRecorder.onerror = (event) => {
          console.error('[MediaRecorder Error]', event.error);
          setStreamError(event.error?.message || 'MediaRecorder failed');
        };

        mediaRecorder.start(timeslice);
      }

      setIsRecording(true);
      setIsMuted(false);

      // Duration counter
      timerIntervalRef.current = setInterval(() => {
        setMetrics((prev) => ({
          ...prev,
          durationSeconds: Math.floor((Date.now() - startTime) / 1000),
        }));
      }, 1000);

      return true;
    } catch (err) {
      console.error('[useAudioStream Error]', err);
      let errMsg = 'Failed to access microphone';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Microphone permission denied. Please allow microphone access in your browser settings.';
      } else if (err.name === 'NotFoundError') {
        errMsg = 'No microphone device found on this system.';
      }
      setStreamError(errMsg);
      setIsRecording(false);
      return false;
    }
  }, [sessionToken, timeslice, streamToServer, onChunkSent]);

  // Stop Audio Recording & Streaming
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    stopLevelMeter();

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    // Notify backend that audio stream has concluded
    if (socket.connected) {
      socket.emit('audio_stream_stop', {
        sessionToken,
        timestamp: Date.now(),
        totalChunks: chunkIndexRef.current,
      });
    }

    setIsRecording(false);
  }, [sessionToken]);

  // Toggle Mute Audio Track
  const toggleMute = useCallback(() => {
    if (mediaStreamRef.current) {
      const audioTracks = mediaStreamRef.current.getAudioTracks();
      if (audioTracks.length > 0) {
        const nextMutedState = !isMuted;
        audioTracks.forEach((track) => {
          track.enabled = !nextMutedState;
        });
        setIsMuted(nextMutedState);
      }
    }
  }, [isMuted]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [stopRecording]);

  return {
    isRecording,
    isMuted,
    audioLevel,
    streamError,
    metrics,
    startRecording,
    stopRecording,
    toggleMute,
  };
}

export default useAudioStream;
