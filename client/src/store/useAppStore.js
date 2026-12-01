import { create } from 'zustand';

export const useAppStore = create((set) => ({
  isConnected: false,
  socketId: null,
  latencyMs: null,
  lastHandshake: null,
  turnState: 'WAITING_FOR_USER', // 'WAITING_FOR_USER' | 'USER_SPEAKING' | 'USER_PAUSED' | 'AI_THINKING' | 'AI_SPEAKING'
  candidateInterim: '',
  aiCurrentTokenStream: '',
  conversation: [], // Array of { id, speaker: 'ai' | 'candidate', text, timestamp }
  logs: [],

  setConnection: (isConnected, socketId = null) =>
    set({ isConnected, socketId }),

  setLatency: (latencyMs) => set({ latencyMs }),

  setHandshake: (handshakeData) => set({ lastHandshake: handshakeData }),

  setTurnState: (turnState) => set({ turnState }),

  setCandidateInterim: (candidateInterim) => set({ candidateInterim }),

  appendAiToken: (token) =>
    set((state) => ({
      aiCurrentTokenStream: state.aiCurrentTokenStream + token,
    })),

  clearAiTokenStream: () => set({ aiCurrentTokenStream: '' }),

  addConversationTurn: (turn) =>
    set((state) => ({
      conversation: [
        ...state.conversation,
        {
          id: Date.now() + Math.random(),
          timestamp: new Date().toISOString(),
          ...turn,
        },
      ],
    })),

  resetSession: () =>
    set({
      turnState: 'WAITING_FOR_USER',
      candidateInterim: '',
      aiCurrentTokenStream: '',
      conversation: [],
    }),

  addLog: (message, type = 'info') =>
    set((state) => ({
      logs: [
        {
          id: Date.now() + Math.random(),
          timestamp: new Date().toLocaleTimeString(),
          message,
          type,
        },
        ...state.logs.slice(0, 59),
      ],
    })),

  clearLogs: () => set({ logs: [] }),
}));
