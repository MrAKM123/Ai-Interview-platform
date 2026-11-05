import mongoose from 'mongoose';

const interviewQuestionSchema = new mongoose.Schema({
  topic: { type: String, required: true },
  questionText: { type: String, required: true },
  expectedKeyPoints: [{ type: String }],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
  weight: { type: Number, default: 1 },
});

const rubricCriteriaSchema = new mongoose.Schema({
  criterion: { type: String, required: true }, // e.g. "Problem Solving", "System Architecture", "Communication"
  description: { type: String },
  maxScore: { type: Number, default: 10 },
  weight: { type: Number, default: 1 },
});

const interviewSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Interview title is required'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Target role is required'],
      trim: true,
    },
    jobDescription: {
      type: String,
      default: '',
    },
    techStack: [{ type: String, trim: true }],
    seniorityLevel: {
      type: String,
      enum: ['intern', 'junior', 'mid', 'senior', 'staff', 'lead'],
      default: 'mid',
    },
    durationMinutes: {
      type: Number,
      default: 30,
      min: 5,
      max: 120,
    },
    promptTemplate: {
      type: String,
      default: `You are an expert, friendly, yet rigorous technical interviewer for hireYou. Your goal is to evaluate the candidate across system design, code fundamentals, and communication skills. Adapt dynamically based on the candidate's answers. Keep your responses concise (under 2-3 sentences per turn) for low-latency conversational audio flow.`,
    },
    questions: [interviewQuestionSchema],
    rubrics: [rubricCriteriaSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
