import mongoose from 'mongoose';

const generatedQuestionSchema = new mongoose.Schema(
  {
    questionNumber: { type: Number, required: true },
    questionText: { type: String, required: true },
    topic: { type: String, default: 'General' },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    expectedKeyPoints: [{ type: String }],
    contextSource: { type: String, default: 'general' }, // "resume" | "job_description" | "topic" | "general"
  },
  { _id: true }
);

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    interviewType: {
      type: String,
      enum: ['technical', 'hr', 'mixed', 'resume', 'job_description'],
      default: 'technical',
    },
    interactionMode: {
      type: String,
      enum: ['audio', 'text'],
      default: 'audio',
    },
    experienceLevel: {
      type: String,
      enum: ['entry', 'junior', 'mid', 'senior', 'lead'],
      default: 'mid',
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    durationMinutes: {
      type: Number,
      default: 30,
      min: 10,
      max: 90,
    },
    questionCount: {
      type: Number,
      default: 5,
      min: 2,
      max: 15,
    },
    topics: [{ type: String, trim: true }],
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
    },
    jobDescriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobDescription',
    },
    generatedQuestions: [generatedQuestionSchema],
    status: {
      type: String,
      enum: ['configured', 'in_progress', 'completed', 'evaluated'],
      default: 'configured',
      index: true,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

export const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
