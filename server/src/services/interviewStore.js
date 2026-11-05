import mongoose from 'mongoose';
import { Interview } from '../models/Interview.js';

class InterviewStore {
  constructor() {
    this.memoryInterviews = new Map();
  }

  isMongoConnected() {
    return mongoose.connection.readyState === 1;
  }

  async saveInterview(interviewData) {
    let savedDoc = null;

    if (this.isMongoConnected()) {
      try {
        if (interviewData._id) {
          savedDoc = await Interview.findByIdAndUpdate(interviewData._id, interviewData, {
            new: true,
            upsert: true,
          });
        } else {
          savedDoc = await Interview.create(interviewData);
        }
      } catch (err) {
        console.warn('[InterviewStore] Mongo saveInterview fallback:', err.message);
      }
    }

    const id = (savedDoc?._id || interviewData._id || `int_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`).toString();
    const memoryRecord = {
      ...interviewData,
      _id: id,
      id,
      createdAt: interviewData.createdAt || new Date(),
      updatedAt: new Date(),
    };

    this.memoryInterviews.set(id, memoryRecord);
    return savedDoc || memoryRecord;
  }

  async findByUserId(userId) {
    const uid = userId?.toString();

    if (this.isMongoConnected()) {
      try {
        const interviews = await Interview.find({ userId: uid }).sort({ createdAt: -1 });
        if (interviews && interviews.length > 0) return interviews;
      } catch (err) {
        console.warn('[InterviewStore] Mongo findByUserId fallback:', err.message);
      }
    }

    return Array.from(this.memoryInterviews.values())
      .filter((i) => i.userId?.toString() === uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async findById(interviewId) {
    const iid = interviewId?.toString();

    if (this.isMongoConnected()) {
      try {
        const interview = await Interview.findById(iid);
        if (interview) return interview;
      } catch (err) {
        console.warn('[InterviewStore] Mongo findById fallback:', err.message);
      }
    }

    return this.memoryInterviews.get(iid) || null;
  }

  async updateInterview(interviewId, updateData) {
    const iid = interviewId?.toString();

    if (this.isMongoConnected()) {
      try {
        const updated = await Interview.findByIdAndUpdate(iid, updateData, { new: true });
        if (updated) return updated;
      } catch (err) {
        console.warn('[InterviewStore] Mongo updateInterview fallback:', err.message);
      }
    }

    const existing = this.memoryInterviews.get(iid);
    if (!existing) return null;

    const merged = { ...existing, ...updateData, updatedAt: new Date() };
    this.memoryInterviews.set(iid, merged);
    return merged;
  }
}

export const interviewStore = new InterviewStore();
export default interviewStore;
