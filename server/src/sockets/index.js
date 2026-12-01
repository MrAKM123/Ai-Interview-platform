import { audioStreamService } from '../services/audioStreamHandler.js';
import { InterviewSessionManager } from './interviewHandler.js';

/**
 * Socket.io Event Handlers for hireYou Real-Time Audio/Text/AI Pipeline
 */
export const registerSocketHandlers = (io) => {
  const interviewManager = new InterviewSessionManager(io);

  io.on('connection', (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    // Welcome handshake
    socket.emit('connection_success', {
      message: 'Successfully connected to hireYou Real-Time AI Pipeline',
      socketId: socket.id,
      timestamp: new Date().toISOString(),
    });

    // Session / Interview Initialize Event
    socket.on('join_session', ({ sessionToken, role, candidateId }) => {
      socket.join(sessionToken);
      console.log(`[Socket.io] Socket ${socket.id} joined session room: ${sessionToken}`);

      // Initialize interview session context with VAD & turn-taking
      interviewManager.initSession(socket, sessionToken, role, candidateId);

      socket.to(sessionToken).emit('peer_joined', {
        socketId: socket.id,
        candidateId,
        timestamp: new Date().toISOString(),
      });

      socket.emit('session_joined', {
        status: 'joined',
        sessionToken,
      });
    });

    // End Interview & Trigger Evaluation
    socket.on('end_interview', async (payload = {}) => {
      console.log(`[Socket.io] End interview requested for socket: ${socket.id}`);
      await interviewManager.endInterview(socket.id, payload);
    });

    // Candidate submits text answer (or recognized Web Speech API dictation)
    socket.on('candidate_text_answer', async ({ text }) => {
      if (text && typeof text === 'string') {
        await interviewManager.handleCandidateTextAnswer(socket.id, text.trim());
      }
    });

    // Candidate skips to next configured question
    socket.on('skip_question', async () => {
      await interviewManager.skipToNextQuestion(socket.id);
    });

    // --- PHASE 2 & 3: AUDIO STREAMING & STT PIPELINE ---

    // 1. Audio Stream Start
    socket.on('audio_stream_start', (data) => {
      const streamContext = audioStreamService.initStream(socket.id, data);
      socket.emit('audio_stream_started', {
        sessionToken: streamContext.sessionToken,
        sampleRate: streamContext.sampleRate,
        mimeType: streamContext.mimeType,
        timestamp: Date.now(),
      });
    });

    // 2. Audio Binary Chunk Receiver -> Route to STT & Metrics
    socket.on('audio_chunk', (data) => {
      const result = audioStreamService.processChunk(socket.id, data);
      
      // Forward chunk buffer into Deepgram STT stream
      if (data.data) {
        interviewManager.processAudioChunk(socket.id, Buffer.from(data.data));
      }

      // Send real-time ACK with latency metrics back to client
      socket.emit('audio_chunk_ack', {
        chunkIndex: result.chunkIndex,
        chunkSize: result.chunkSize,
        chunkLatency: result.chunkLatency,
        chunksReceived: result.chunksReceived,
        totalBytes: result.totalBytes,
        serverTimestamp: Date.now(),
      });
    });

    // 3. Audio Stream Stop
    socket.on('audio_stream_stop', (data) => {
      const summary = audioStreamService.endStream(socket.id, data);
      if (summary) {
        socket.emit('audio_stream_stopped', summary);
      }
    });

    // Ping / Latency metric tester
    socket.on('ping_check', (timestamp, callback) => {
      if (typeof callback === 'function') {
        callback({
          clientTimestamp: timestamp,
          serverTimestamp: Date.now(),
        });
      }
    });

    // WebRTC Signaling Handlers
    socket.on('webrtc_offer', ({ sessionToken, sdp }) => {
      socket.to(sessionToken).emit('webrtc_offer', { senderId: socket.id, sdp });
    });

    socket.on('webrtc_answer', ({ sessionToken, sdp }) => {
      socket.to(sessionToken).emit('webrtc_answer', { senderId: socket.id, sdp });
    });

    socket.on('webrtc_ice_candidate', ({ sessionToken, candidate }) => {
      socket.to(sessionToken).emit('webrtc_ice_candidate', { senderId: socket.id, candidate });
    });

    // Disconnect event
    socket.on('disconnect', (reason) => {
      console.log(`[Socket.io] Client disconnected: ${socket.id} (Reason: ${reason})`);
      audioStreamService.handleDisconnect(socket.id);
      interviewManager.destroySession(socket.id);
    });
  });
};
