import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

class UserStore {
  constructor() {
    this.memoryUsers = new Map();
  }

  isMongoConnected() {
    return mongoose.connection.readyState === 1;
  }

  async findByEmail(email, includePassword = false) {
    const cleanEmail = email.toLowerCase().trim();
    if (this.isMongoConnected()) {
      try {
        const query = User.findOne({ email: cleanEmail });
        if (includePassword) {
          query.select('+password');
        }
        const user = await query.exec();
        if (user) return user;
      } catch (err) {
        console.warn('[UserStore] Mongo findByEmail fallback:', err.message);
      }
    }

    // In-memory lookup
    const memoryUser = Array.from(this.memoryUsers.values()).find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (!memoryUser) return null;

    return this._wrapMemoryUser(memoryUser, includePassword);
  }

  async findById(id) {
    if (this.isMongoConnected()) {
      try {
        const user = await User.findById(id);
        if (user) return user;
      } catch (err) {
        console.warn('[UserStore] Mongo findById fallback:', err.message);
      }
    }

    const memoryUser = this.memoryUsers.get(id.toString());
    if (!memoryUser) return null;
    return this._wrapMemoryUser(memoryUser);
  }

  async createUser({ name, email, password, targetRole, experienceLevel, skills }) {
    const cleanEmail = email.toLowerCase().trim();

    if (this.isMongoConnected()) {
      try {
        const newUser = await User.create({
          name,
          email: cleanEmail,
          password,
          targetRole,
          experienceLevel,
          skills: skills || [],
        });
        return newUser;
      } catch (err) {
        console.warn('[UserStore] Mongo create fallback:', err.message);
      }
    }

    // In-memory create
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

    const memoryUser = {
      _id: userId,
      id: userId,
      name,
      email: cleanEmail,
      password: hashedPassword,
      avatar: '',
      targetRole: targetRole || 'Full-Stack Developer',
      experienceLevel: experienceLevel || 'mid',
      skills: skills || ['JavaScript', 'React', 'Node.js'],
      bio: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.memoryUsers.set(userId, memoryUser);
    return this._wrapMemoryUser(memoryUser);
  }

  async updateUser(id, updateData) {
    if (this.isMongoConnected()) {
      try {
        const updated = await User.findByIdAndUpdate(id, updateData, {
          new: true,
          runValidators: true,
        });
        if (updated) return updated;
      } catch (err) {
        console.warn('[UserStore] Mongo updateUser fallback:', err.message);
      }
    }

    const existing = this.memoryUsers.get(id.toString());
    if (!existing) return null;

    const updatedMemory = {
      ...existing,
      ...updateData,
      updatedAt: new Date(),
    };
    this.memoryUsers.set(id.toString(), updatedMemory);
    return this._wrapMemoryUser(updatedMemory);
  }

  async findByResetToken(token) {
    if (this.isMongoConnected()) {
      try {
        const user = await User.findOne({
          resetPasswordToken: token,
          resetPasswordExpire: { $gt: Date.now() },
        });
        if (user) return user;
      } catch (err) {
        console.warn('[UserStore] Mongo findByResetToken fallback:', err.message);
      }
    }

    const memoryUser = Array.from(this.memoryUsers.values()).find(
      (u) =>
        u.resetPasswordToken === token &&
        u.resetPasswordExpire &&
        new Date(u.resetPasswordExpire) > new Date()
    );

    if (!memoryUser) return null;
    return this._wrapMemoryUser(memoryUser, true);
  }

  async ensureDemoUser() {
    const demoEmail = 'aarav.sharma@hireyou.dev';
    try {
      const existing = await this.findByEmail(demoEmail);
      if (existing) return existing;

      const created = await this.createUser({
        name: 'Aarav Sharma',
        email: demoEmail,
        password: 'Password123!',
        targetRole: 'Senior Full-Stack Engineer',
        experienceLevel: 'senior',
        skills: ['React', 'Node.js', 'TypeScript', 'MongoDB', 'Redis', 'System Design'],
      });
      console.log('[UserStore] Demo candidate seeded (aarav.sharma@hireyou.dev)');
      return created;
    } catch (err) {
      console.warn('[UserStore] Demo seed note:', err.message);
      return null;
    }
  }

  _wrapMemoryUser(raw, includePassword = false) {
    const userObj = { ...raw };
    if (!includePassword) {
      delete userObj.password;
    }

    userObj.comparePassword = async (candidatePassword) => {
      return await bcrypt.compare(candidatePassword, raw.password);
    };

    userObj.save = async function () {
      return this;
    };

    return userObj;
  }
}

export const userStore = new UserStore();
export default userStore;
