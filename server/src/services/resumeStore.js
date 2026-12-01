import mongoose from 'mongoose';
import { Resume } from '../models/Resume.js';

class ResumeStore {
  constructor() {
    this.memoryResumes = new Map();
  }

  isMongoConnected() {
    return mongoose.connection.readyState === 1;
  }

  async saveResume(resumeData) {
    let savedDoc = null;

    if (this.isMongoConnected()) {
      try {
        if (resumeData._id) {
          savedDoc = await Resume.findByIdAndUpdate(resumeData._id, resumeData, {
            new: true,
            upsert: true,
          });
        } else {
          savedDoc = await Resume.create(resumeData);
        }
      } catch (err) {
        console.warn('[ResumeStore] Mongo saveResume fallback:', err.message);
      }
    }

    const id = (savedDoc?._id || resumeData._id || `res_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`).toString();
    const memoryRecord = {
      ...resumeData,
      _id: id,
      id,
      createdAt: resumeData.createdAt || new Date(),
      updatedAt: new Date(),
    };

    this.memoryResumes.set(id, memoryRecord);
    return savedDoc || memoryRecord;
  }

  async findByUserId(userId) {
    const uid = userId?.toString();

    if (this.isMongoConnected()) {
      try {
        const resumes = await Resume.find({ userId: uid }).sort({ createdAt: -1 });
        if (resumes && resumes.length > 0) return resumes;
      } catch (err) {
        console.warn('[ResumeStore] Mongo findByUserId fallback:', err.message);
      }
    }

    return Array.from(this.memoryResumes.values())
      .filter((r) => r.userId?.toString() === uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async findById(resumeId) {
    const rid = resumeId?.toString();

    if (this.isMongoConnected()) {
      try {
        const resume = await Resume.findById(rid);
        if (resume) return resume;
      } catch (err) {
        console.warn('[ResumeStore] Mongo findById fallback:', err.message);
      }
    }

    return this.memoryResumes.get(rid) || null;
  }

  async deleteResume(resumeId, userId) {
    const rid = resumeId?.toString();
    const uid = userId?.toString();
    let deletedInMongo = false;

    if (this.isMongoConnected()) {
      try {
        const res = await Resume.findOneAndDelete({ _id: rid, userId: uid });
        deletedInMongo = Boolean(res);
      } catch (err) {
        console.warn('[ResumeStore] Mongo deleteResume fallback:', err.message);
      }
    }

    const item = this.memoryResumes.get(rid);
    let deletedInMemory = false;
    if (item && item.userId?.toString() === uid) {
      this.memoryResumes.delete(rid);
      deletedInMemory = true;
    }
    return deletedInMongo || deletedInMemory;
  }
}

export const resumeStore = new ResumeStore();
export default resumeStore;
