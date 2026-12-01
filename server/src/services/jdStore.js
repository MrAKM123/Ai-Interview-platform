import mongoose from 'mongoose';
import { JobDescription } from '../models/JobDescription.js';

class JdStore {
  constructor() {
    this.memoryJds = new Map();
  }

  isMongoConnected() {
    return mongoose.connection.readyState === 1;
  }

  async saveJd(jdData) {
    let savedDoc = null;

    if (this.isMongoConnected()) {
      try {
        if (jdData._id) {
          savedDoc = await JobDescription.findByIdAndUpdate(jdData._id, jdData, {
            new: true,
            upsert: true,
          });
        } else {
          savedDoc = await JobDescription.create(jdData);
        }
      } catch (err) {
        console.warn('[JdStore] Mongo saveJd fallback:', err.message);
      }
    }

    const id = (savedDoc?._id || jdData._id || `jd_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`).toString();
    const memoryRecord = {
      ...jdData,
      _id: id,
      id,
      createdAt: jdData.createdAt || new Date(),
      updatedAt: new Date(),
    };

    this.memoryJds.set(id, memoryRecord);
    return savedDoc || memoryRecord;
  }

  async findByUserId(userId) {
    const uid = userId?.toString();

    if (this.isMongoConnected()) {
      try {
        const jds = await JobDescription.find({ userId: uid }).sort({ createdAt: -1 });
        if (jds && jds.length > 0) return jds;
      } catch (err) {
        console.warn('[JdStore] Mongo findByUserId fallback:', err.message);
      }
    }

    return Array.from(this.memoryJds.values())
      .filter((j) => j.userId?.toString() === uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async findById(jdId) {
    const jid = jdId?.toString();

    if (this.isMongoConnected()) {
      try {
        const jd = await JobDescription.findById(jid);
        if (jd) return jd;
      } catch (err) {
        console.warn('[JdStore] Mongo findById fallback:', err.message);
      }
    }

    return this.memoryJds.get(jid) || null;
  }

  async deleteJd(jdId, userId) {
    const jid = jdId?.toString();
    const uid = userId?.toString();
    let deletedInMongo = false;

    if (this.isMongoConnected()) {
      try {
        const res = await JobDescription.findOneAndDelete({ _id: jid, userId: uid });
        deletedInMongo = Boolean(res);
      } catch (err) {
        console.warn('[JdStore] Mongo deleteJd fallback:', err.message);
      }
    }

    const item = this.memoryJds.get(jid);
    let deletedInMemory = false;
    if (item && item.userId?.toString() === uid) {
      this.memoryJds.delete(jid);
      deletedInMemory = true;
    }
    return deletedInMongo || deletedInMemory;
  }
}

export const jdStore = new JdStore();
export default jdStore;
