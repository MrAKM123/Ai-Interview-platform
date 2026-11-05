import https from 'https';
import { EventEmitter } from 'events';

/**
 * TTSService
 * Streams synthesized speech using Deepgram Aura or fallback speech synthesis.
 */
export class TTSService extends EventEmitter {
  constructor() {
    super();
    this.apiKey = process.env.DEEPGRAM_API_KEY;
    this.voiceModel = 'aura-asteria-en'; // Low-latency conversational voice
  }

  /**
   * Synthesize text to audio stream and pipe chunks through callback
   */
  async synthesizeAndStream({ text, onAudioChunk, onStart, onEnd }) {
    if (!text || text.trim().length === 0) return;

    if (onStart) onStart();

    if (!this.apiKey || this.apiKey.includes('your_deepgram_api_key')) {
      console.warn('[TTS Service] DEEPGRAM_API_KEY missing. Emitting synthesized text indicator for browser client TTS.');
      if (onEnd) onEnd({ durationMs: 500, mode: 'client_fallback' });
      return;
    }

    try {
      const postData = JSON.stringify({ text });

      const options = {
        hostname: 'api.deepgram.com',
        path: `/v1/speak?model=${this.voiceModel}&encoding=linear16&sample_rate=24000`,
        method: 'POST',
        headers: {
          Authorization: `Token ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
      };

      const req = https.request(options, (res) => {
        if (res.statusCode !== 200) {
          console.error(`[Deepgram TTS Error] Status code: ${res.statusCode}`);
          if (onEnd) onEnd({ error: `Status ${res.statusCode}` });
          return;
        }

        res.on('data', (chunk) => {
          if (onAudioChunk) {
            onAudioChunk(chunk);
          }
        });

        res.on('end', () => {
          if (onEnd) onEnd({ mode: 'deepgram_aura' });
        });
      });

      req.on('error', (e) => {
        console.error('[Deepgram TTS Request Error]', e);
        if (onEnd) onEnd({ error: e.message });
      });

      req.write(postData);
      req.end();
    } catch (err) {
      console.error('[TTS Service Error]', err);
      if (onEnd) onEnd({ error: err.message });
    }
  }

  /**
   * Sentence-level chunk accumulator for streaming LLM-to-TTS pipeline
   */
  createSentenceBuffer({ onSentenceReady }) {
    let buffer = '';
    const sentenceDelimiters = /[.?!;]\s+/;

    return {
      addToken: (token) => {
        buffer += token;
        const match = buffer.match(sentenceDelimiters);
        if (match && match.index !== undefined) {
          const cutIndex = match.index + match[0].length;
          const sentence = buffer.slice(0, cutIndex).trim();
          buffer = buffer.slice(cutIndex);
          if (sentence.length > 0 && onSentenceReady) {
            onSentenceReady(sentence);
          }
        }
      },
      flush: () => {
        const remaining = buffer.trim();
        buffer = '';
        if (remaining.length > 0 && onSentenceReady) {
          onSentenceReady(remaining);
        }
      },
    };
  }
}

export const ttsService = new TTSService();
export default ttsService;
