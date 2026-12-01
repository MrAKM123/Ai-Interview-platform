import { createClient, LiveTranscriptionEvents } from '@deepgram/sdk';
import { EventEmitter } from 'events';

/**
 * STTService
 * Manages streaming WebSocket connections to Deepgram Live Transcription API.
 */
export class STTService extends EventEmitter {
  constructor() {
    super();
    this.apiKey = process.env.DEEPGRAM_API_KEY;
    this.client = this.apiKey ? createClient(this.apiKey) : null;
    this.connections = new Map(); // socketId -> liveConnection
  }

  isConfigured() {
    return Boolean(this.apiKey && !this.apiKey.includes('your_deepgram_api_key'));
  }

  /**
   * Create or retrieve a live STT WebSocket stream for a specific socket
   */
  createLiveStream(socketId, options = {}) {
    if (!this.isConfigured()) {
      console.warn(`[STT Service] DEEPGRAM_API_KEY is missing or unset. Running in simulated STT mode for development.`);
      return this._createMockLiveStream(socketId);
    }

    try {
      // Configure Deepgram live streaming options (auto-detects containerized WebM/Opus)
      const isRawPcm = options.mimeType?.includes('linear16');
      const deepgramLive = this.client.listen.live({
        model: 'nova-2',
        language: 'en-US',
        smart_format: true,
        punctuate: true,
        interim_results: true,
        endpointing: 300, // ms of silence to declare endpoint
        vad_events: true,
        ...(isRawPcm ? { encoding: 'linear16', sample_rate: options.sampleRate || 16000, channels: 1 } : {}),
      });

      // Bind Deepgram Live Events
      deepgramLive.on(LiveTranscriptionEvents.Open, () => {
        console.log(`[Deepgram STT] Live WebSocket opened for socket: ${socketId}`);
        this.emit('stt:ready', { socketId });
      });

      deepgramLive.on(LiveTranscriptionEvents.Transcript, (data) => {
        const transcript = data.channel?.alternatives?.[0]?.transcript || '';
        const isFinal = data.is_final || false;
        const speechFinal = data.speech_final || false;
        const confidence = data.channel?.alternatives?.[0]?.confidence || 0;

        if (transcript.trim().length > 0) {
          this.emit('transcript', {
            socketId,
            transcript: transcript.trim(),
            isFinal,
            speechFinal,
            confidence,
            timestamp: Date.now(),
          });
        }
      });

      deepgramLive.on(LiveTranscriptionEvents.SpeechStarted, () => {
        this.emit('speech:start', { socketId, timestamp: Date.now() });
      });

      deepgramLive.on(LiveTranscriptionEvents.UtteranceEnd, () => {
        this.emit('speech:end', { socketId, timestamp: Date.now() });
      });

      deepgramLive.on(LiveTranscriptionEvents.Error, (err) => {
        console.error(`[Deepgram STT Error] [${socketId}]`, err);
        this.emit('stt:error', { socketId, error: err.message || err });
      });

      deepgramLive.on(LiveTranscriptionEvents.Close, () => {
        console.log(`[Deepgram STT] Connection closed for socket: ${socketId}`);
        this.connections.delete(socketId);
      });

      this.connections.set(socketId, deepgramLive);
      return deepgramLive;
    } catch (error) {
      console.error(`[Deepgram STT Initialization Error]`, error);
      return this._createMockLiveStream(socketId);
    }
  }

  /**
   * Send binary audio chunk to Deepgram
   */
  sendAudioChunk(socketId, buffer) {
    const liveConnection = this.connections.get(socketId);
    if (liveConnection && typeof liveConnection.send === 'function') {
      try {
        if (liveConnection.getReadyState() === 1) { // WebSocket.OPEN
          liveConnection.send(buffer);
        }
      } catch (err) {
        console.error(`[Deepgram Send Chunk Error]`, err);
      }
    }
  }

  /**
   * Close live STT stream
   */
  closeStream(socketId) {
    const liveConnection = this.connections.get(socketId);
    if (liveConnection) {
      try {
        if (typeof liveConnection.finish === 'function') {
          liveConnection.finish();
        }
      } catch (err) {
        console.error(`[Deepgram Finish Error]`, err);
      }
      this.connections.delete(socketId);
    }
  }

  /**
   * Development Mock STT Stream (when Deepgram API key is not configured)
   */
  _createMockLiveStream(socketId) {
    const mock = {
      send: (buffer) => {
        // Periodic simulated transcript for testing without an API key
      },
      getReadyState: () => 1,
      finish: () => {},
    };
    this.connections.set(socketId, mock);
    return mock;
  }
}

export const sttService = new STTService();
export default sttService;
