import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization reference is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Candidate name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Candidate email is required'],
      lowercase: true,
      trim: true,
      index: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    resumeUrl: {
      type: String,
      default: '',
    },
    parsedResume: {
      summary: { type: String, default: '' },
      skills: [{ type: String, trim: true }],
      experienceYears: { type: Number, default: 0 },
      workHistory: [
        {
          role: String,
          company: String,
          duration: String,
          highlights: [String],
        },
      ],
      education: [
        {
          degree: String,
          institution: String,
          year: String,
        },
      ],
    },
    status: {
      type: String,
      enum: ['invited', 'in_progress', 'completed', 'reviewed', 'rejected', 'offered'],
      default: 'invited',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

candidateSchema.index({ organizationId: 1, email: 1 }, { unique: true });

export const Candidate = mongoose.model('Candidate', candidateSchema);
export default Candidate;
