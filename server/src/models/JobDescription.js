import mongoose from 'mongoose';

const tailoredQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    topic: { type: String, default: '' },
    targetedRequirement: { type: String, default: '' },
    difficulty: { type: String, default: 'Medium' },
  },
  { _id: false }
);

const jobDescriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      default: '',
      trim: true,
    },
    rawText: {
      type: String,
      required: true,
    },
    extractedSkills: [{ type: String }],
    technicalRequirements: [{ type: String }],
    experienceExpectations: {
      type: String,
      default: '3+ years',
    },
    resumeComparison: {
      matchedSkills: [{ type: String }],
      missingSkills: [{ type: String }],
      readinessAssessment: { type: String, default: '' },
      tailoredQuestions: [tailoredQuestionSchema],
    },
  },
  {
    timestamps: true,
  }
);

export const JobDescription = mongoose.model('JobDescription', jobDescriptionSchema);
export default JobDescription;
