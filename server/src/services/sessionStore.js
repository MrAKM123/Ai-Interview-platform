import mongoose from 'mongoose';
import { Session } from '../models/Session.js';

/**
 * In-memory fallback session store for local dev when MongoDB is offline
 */
class SessionStore {
  constructor() {
    this.memorySessions = new Map();
  }

  isMongoConnected() {
    return mongoose.connection.readyState === 1;
  }

  async getSession(sessionTokenOrId) {
    if (this.isMongoConnected()) {
      try {
        let session = await Session.findOne({ sessionToken: sessionTokenOrId });
        if (!session && sessionTokenOrId.match?.(/^[0-9a-fA-F]{24}$/)) {
          session = await Session.findById(sessionTokenOrId);
        }
        if (session) return session;
      } catch (err) {
        console.warn('[SessionStore] Mongo getSession error:', err.message);
      }
    }

    return this.memorySessions.get(sessionTokenOrId) || null;
  }

  async saveSession(sessionData) {
    const token = sessionData.sessionToken;
    let savedDoc = null;

    if (this.isMongoConnected()) {
      try {
        savedDoc = await Session.findOneAndUpdate(
          { sessionToken: token },
          { ...sessionData },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.warn('[SessionStore] Mongo saveSession error:', err.message);
      }
    }

    const existingMemory = this.memorySessions.get(token) || {};
    const updatedMemory = {
      ...existingMemory,
      ...sessionData,
      save: async () => true,
    };
    this.memorySessions.set(token, updatedMemory);

    return savedDoc || updatedMemory;
  }

  getAllSessions() {
    return Array.from(this.memorySessions.values());
  }
}

export const sessionStore = new SessionStore();
export default sessionStore;
