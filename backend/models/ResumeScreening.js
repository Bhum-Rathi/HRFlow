import mongoose from 'mongoose';

const scoreBreakdownItemSchema = new mongoose.Schema(
  {
    factor: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    weight: { type: Number, required: true, min: 0, max: 100 },
    rationale: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const resumeAnalysisSchema = new mongoose.Schema(
  {
    skillsFound: { type: [String], default: [] },
    matchingSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    education: { type: String, default: 'Not provided', trim: true },
    experienceSummary: { type: String, default: 'Not provided', trim: true },
    relevantWorkExperience: { type: [String], default: [] },
    strengths: { type: [String], default: [] },
    areasForImprovement: { type: [String], default: [] },
    scoreExplanation: { type: String, default: '', trim: true },
    scoreBreakdown: { type: [scoreBreakdownItemSchema], default: [] },
  },
  { _id: false }
);

const resumeScreeningSchema = new mongoose.Schema(
  {
    screenedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    candidateName: {
      type: String,
      trim: true,
      default: 'Not provided',
    },
    candidateEmail: {
      type: String,
      trim: true,
      default: 'Not provided',
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
    },
    storedFileName: {
      type: String,
      required: true,
      select: false, // Never expose server filesystem identifiers in list responses
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    jobTitle: {
      type: String,
      required: [true, 'Job title is required.'],
      trim: true,
      maxlength: [150, 'Job title cannot exceed 150 characters.'],
    },
    jobDescription: {
      type: String,
      required: [true, 'Job description is required.'],
      trim: true,
      maxlength: [8000, 'Job description cannot exceed 8000 characters.'],
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    minExperienceYears: {
      type: Number,
      default: 0,
      min: [0, 'Minimum experience cannot be negative.'],
      max: [50, 'Minimum experience seems invalid.'],
    },
    extractedText: {
      type: String,
      default: '',
      select: false, // Kept only for audit/retention; excluded from standard API payloads
    },
    extractedTextExpiresAt: {
      type: Date,
      default: null,
    },
    analysis: {
      type: resumeAnalysisSchema,
      required: true,
    },
    matchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    aiProvider: {
      type: String,
      required: true,
      trim: true,
    },
    aiModel: {
      type: String,
      required: true,
      trim: true,
    },
    screenedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.storedFileName;
        delete ret.__v;
        return ret;
      },
    },
  }
);

resumeScreeningSchema.index({ jobTitle: 1, screenedAt: -1 });
resumeScreeningSchema.index({ candidateName: 1 });
resumeScreeningSchema.index({ matchScore: -1 });

const ResumeScreening = mongoose.model('ResumeScreening', resumeScreeningSchema);
export default ResumeScreening;
