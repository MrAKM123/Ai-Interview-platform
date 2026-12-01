import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const transcriptTurnSchema = new mongoose.Schema(
  {
    speaker: {
      type: String,
      enum: ['ai', 'candidate', 'system'],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    latencyMs: {
      type: Number,
      default: 0,
    },
    audioClipUrl: {
      type: String,
      default: '',
    },
  },
  { _id: true }
);

const skillBreakdownSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true },
    score: { type: Number, min: 0, max: 100, required: true },
    rationale: { type: String, required: true },
    evidenceQuotes: [{ type: String }],
  },
  { _id: false }
);

const studyPlanItemSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    actionableExercise: { type: String, required: true },
  },
  { _id: false }
);

const sessionReportSchema = new mongoose.Schema(
  {
    overallScore: { type: Number, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['Strong Pass', 'Pass', 'Borderline', 'Reject', 'Pending'],
      default: 'Pending',
    },
    summary: { type: String, default: '' },
    breakdown: [skillBreakdownSchema],
    strengths: [{ type: String }],
    areasOfImprovement: [{ type: String }],
    personalizedStudyPlan: [studyPlanItemSchema],
    antiGamingFlags: [{ type: String }],
    evaluatedAt: { type: Date },
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      index: true,
    },
    sessionToken: {
      type: String,
      default: () => uuidv4(),
      unique: true,
      index: true,
    },
    role: {
      type: String,
      default: 'Senior Full-Stack Engineer',
    },
    interviewType: {
      type: String,
      default: 'technical',
    },
    interactionMode: {
      type: String,
      enum: ['audio', 'text'],
      default: 'audio',
    },
    experienceLevel: {
      type: String,
      default: 'mid',
    },
    difficulty: {
      type: String,
      default: 'medium',
    },
    durationMinutes: {
      type: Number,
      default: 30,
    },
    topics: [{ type: String }],
    configuredQuestions: [{ type: mongoose.Schema.Types.Mixed }],
    currentQuestionIndex: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'connected', 'in_progress', 'completed', 'evaluating', 'evaluated', 'terminated', 'failed'],
      default: 'pending',
      index: true,
    },
    startedAt: {
      type: Date,
    },
    endedAt: {
      type: Date,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    transcript: [transcriptTurnSchema],
    metrics: {
      averageLatencyMs: { type: Number, default: 0 },
      audioPacketLoss: { type: Number, default: 0 },
      interruptionCount: { type: Number, default: 0 },
    },
    report: {
      type: sessionReportSchema,
      default: () => ({
        overallScore: 0,
        status: 'Pending',
        summary: '',
        breakdown: [],
        strengths: [],
        areasOfImprovement: [],
        antiGamingFlags: [],
      }),
    },
    recordingUrl: {
      type: String,
      default: '',
    },
    socketConnectionInfo: {
      socketId: { type: String, default: '' },
      connectedAt: { type: Date },
      disconnectedAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

export const Session = mongoose.model('Session', sessionSchema);
export default Session;
