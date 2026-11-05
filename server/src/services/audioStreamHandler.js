import { EventEmitter } from 'events';

/**
 * AudioStreamService
 * Manages active bi-directional audio sessions, chunk buffers, and latency metrics.
 */
class AudioStreamService extends EventEmitter {
  constructor() {
    super();
    // In-memory active streams map: socketId -> StreamContext
    this.activeStreams = new Map();
  }

  /**
   * Initialize a new audio stream session for a connected client
   */
  initStream(socketId, { sessionToken, mimeType, sampleRate, timestamp }) {
    const streamContext = {
      socketId,
      sessionToken,
      mimeType: mimeType || 'audio/webm;codecs=opus',
      sampleRate: sampleRate || 16000,
      startTime: timestamp || Date.now(),
      lastChunkTime: Date.now(),
      chunksReceived: 0,
      totalBytes: 0,
      bufferChunks: [],
      isActive: true,
    };

    this.activeStreams.set(socketId, streamContext);
    console.log(`[AudioStream] Stream initialized for socket ${socketId} (Session: ${sessionToken}, Format: ${streamContext.mimeType})`);
    
    this.emit('stream:start', streamContext);
    return streamContext;
  }

  /**
   * Handle an incoming audio binary chunk from the client
   */
  processChunk(socketId, { sessionToken, chunkIndex, data, size, timestamp }) {
    let streamContext = this.activeStreams.get(socketId);

    if (!streamContext) {
      // Auto-initialize if start was missed
      streamContext = this.initStream(socketId, {
        sessionToken,
        mimeType: 'audio/webm;codecs=opus',
        sampleRate: 16000,
        timestamp: timestamp || Date.now(),
      });
    }

    const chunkBuffer = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const chunkSize = size || chunkBuffer.length;
    const now = Date.now();
    const chunkLatency = timestamp ? now - timestamp : 0;

    streamContext.chunksReceived += 1;
    streamContext.totalBytes += chunkSize;
    streamContext.lastChunkTime = now;
    
    // Maintain rolling buffer (e.g. for inspection or saving)
    streamContext.bufferChunks.push(chunkBuffer);

    this.emit('stream:chunk', {
      socketId,
      sessionToken,
      chunkIndex,
      chunkSize,
      chunkLatency,
      totalBytes: streamContext.totalBytes,
      chunksReceived: streamContext.chunksReceived,
      buffer: chunkBuffer,
    });

    return {
      chunkIndex,
      chunkSize,
      chunkLatency,
      chunksReceived: streamContext.chunksReceived,
      totalBytes: streamContext.totalBytes,
    };
  }

  /**
   * Conclude an active audio stream session
   */
  endStream(socketId, { sessionToken, totalChunks, timestamp }) {
    const streamContext = this.activeStreams.get(socketId);
    if (!streamContext) return null;

    const endTime = timestamp || Date.now();
    const durationSeconds = ((endTime - streamContext.startTime) / 1000).toFixed(2);

    const summary = {
      socketId,
      sessionToken: streamContext.sessionToken,
      durationSeconds: Number(durationSeconds),
      totalChunksReceived: streamContext.chunksReceived,
      expectedChunks: totalChunks ?? streamContext.chunksReceived,
      totalBytes: streamContext.totalBytes,
      averageChunkSize: streamContext.chunksReceived > 0 
        ? Math.round(streamContext.totalBytes / streamContext.chunksReceived) 
        : 0,
    };

    console.log(`[AudioStream] Stream ended for socket ${socketId}. Duration: ${summary.durationSeconds}s, Bytes: ${summary.totalBytes}, Chunks: ${summary.totalChunksReceived}`);

    this.activeStreams.delete(socketId);
    this.emit('stream:stop', summary);
    return summary;
  }

  /**
   * Cleanup on client disconnect
   */
  handleDisconnect(socketId) {
    if (this.activeStreams.has(socketId)) {
      this.endStream(socketId, { timestamp: Date.now() });
    }
  }
}

export const audioStreamService = new AudioStreamService();
export default audioStreamService;
