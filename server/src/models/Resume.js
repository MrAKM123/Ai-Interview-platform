import mongoose from 'mongoose';

const workHistorySchema = new mongoose.Schema(
  {
    role: { type: String, default: '' },
    company: { type: String, default: '' },
    duration: { type: String, default: '' },
    highlights: [{ type: String }],
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    technologies: [{ type: String }],
    description: { type: String, default: '' },
    highlights: [{ type: String }],
  },
  { _id: false }
);

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, default: '' },
    institution: { type: String, default: '' },
    year: { type: String, default: '' },
    grade: { type: String, default: '' },
  },
  { _id: false }
);

const suggestedQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    topic: { type: String, default: '' },
    relatedTo: { type: String, default: '' }, // e.g. "Project: Realtime Chat", "Skill: Redis"
    expectedDepth: { type: String, default: 'Intermediate' }, // "Fundamental" | "Intermediate" | "Advanced"
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    extractedText: {
      type: String,
      default: '',
    },
    parsedData: {
      candidateName: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      skills: [{ type: String }],
      experienceYears: { type: Number, default: 0 },
      workHistory: [workHistorySchema],
      projects: [projectSchema],
      education: [educationSchema],
    },
    analysis: {
      summary: { type: String, default: '' },
      domain: { type: String, default: 'Full-Stack Development' },
      seniorityEstimate: { type: String, default: 'Mid' },
      strengths: [{ type: String }],
      potentialGaps: [{ type: String }],
      recommendedTopics: [{ type: String }],
      suggestedQuestions: [suggestedQuestionSchema],
    },
  },
  {
    timestamps: true,
  }
);

export const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;
