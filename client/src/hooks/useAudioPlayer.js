import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * useAudioPlayer - Gapless Web Audio API Queue Player
 * 
 * Manages streaming chunks of audio received from the backend (TTS / AI voice),
 * schedules playback seamlessly on AudioContext.currentTime timeline to prevent pops,
 * and handles barge-in interruptions.
 */
export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [queueLength, setQueueLength] = useState(0);

  const audioContextRef = useRef(null);
  const scheduledTimeRef = useRef(0);
  const activeSourcesRef = useRef([]);
  const isUnlockedRef = useRef(false);

  // Initialize or resume AudioContext
  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioContextRef.current = new AudioCtx({ latencyHint: 'interactive' });
      scheduledTimeRef.current = 0;
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, []);

  /**
   * Unlock AudioContext on first user interaction (browser autoplay policy requirement)
   */
  const unlockAudioContext = useCallback(async () => {
    if (isUnlockedRef.current) return;
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    isUnlockedRef.current = true;
  }, [getAudioContext]);

  /**
   * Play an individual audio buffer chunk gaplessly
   */
  const enqueueAudioChunk = useCallback(
    async (arrayBufferData) => {
      try {
        const ctx = getAudioContext();
        // Convert to ArrayBuffer if Blob or Buffer
        const buffer =
          arrayBufferData instanceof ArrayBuffer
            ? arrayBufferData
            : arrayBufferData.buffer || (await new Response(arrayBufferData).arrayBuffer());

        if (!buffer || buffer.byteLength === 0) return;

        // Clone arrayBuffer before decoding because decodeAudioData detaches the buffer
        const bufferCopy = buffer.slice(0);
        const decodedBuffer = await ctx.decodeAudioData(bufferCopy);

        // Schedule playback on continuous timeline
        const now = ctx.currentTime;
        // If scheduled time is in the past, reset to now
        const startTime = Math.max(now + 0.03, scheduledTimeRef.current);

        const source = ctx.createBufferSource();
        source.buffer = decodedBuffer;
        source.connect(ctx.destination);

        source.start(startTime);
        scheduledTimeRef.current = startTime + decodedBuffer.duration;

        activeSourcesRef.current.push(source);
        setIsPlaying(true);
        setQueueLength((q) => q + 1);

        source.onended = () => {
          activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
          setQueueLength((q) => Math.max(0, q - 1));
          if (activeSourcesRef.current.length === 0) {
            setIsPlaying(false);
          }
        };
      } catch (err) {
        console.warn('[useAudioPlayer] Decode/playback chunk warning:', err);
      }
    },
    [getAudioContext]
  );

  /**
   * Stop all playback immediately and clear queue (Barge-in / User speaking)
   */
  const stopAll = useCallback(() => {
    activeSourcesRef.current.forEach((source) => {
      try {
        source.stop();
        source.disconnect();
      } catch (e) {}
    });
    activeSourcesRef.current = [];
    scheduledTimeRef.current = 0;
    setIsPlaying(false);
    setQueueLength(0);
  }, []);

  useEffect(() => {
    return () => {
      stopAll();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [stopAll]);

  return {
    isPlaying,
    queueLength,
    enqueueAudioChunk,
    stopAll,
    unlockAudioContext,
  };
}

export default useAudioPlayer;
