import mongoose from 'mongoose';

// Disable query buffering so operations don't hang if MongoDB is offline in local dev
mongoose.set('bufferCommands', false);

export const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/hireyou';
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: process.env.MONGODB_URI ? 10000 : 2000,
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(`[Database Warning] Could not connect to MongoDB at ${process.env.MONGODB_URI || 'mongodb://localhost:27017/hireyou'}: ${error.message}`);
    console.warn(`[Database Warning] In-memory persistence fallback enabled for local development.`);
  }
};
