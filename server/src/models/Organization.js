import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: [true, 'Organization slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    apiKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    plan: {
      type: String,
      enum: ['free', 'starter', 'pro', 'enterprise'],
      default: 'free',
    },
    settings: {
      customBranding: {
        logoUrl: { type: String, default: '' },
        primaryColor: { type: String, default: '#14b8a6' },
      },
      defaultInterviewDurationMinutes: {
        type: Number,
        default: 30,
        min: 5,
        max: 120,
      },
      allowedDomains: [{ type: String, trim: true, lowercase: true }],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Organization = mongoose.model('Organization', organizationSchema);
export default Organization;
