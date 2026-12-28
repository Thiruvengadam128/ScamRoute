import mongoose, { Schema } from 'mongoose'
import { containsSensitiveCredentials } from '../utils/containsSensitiveCredentials.js'

const indicatorSchema = new Schema(
  {
    code: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, trim: true, maxlength: 100 },
    label: { type: String, required: true, trim: true, maxlength: 200 },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    points: { type: Number, min: 0, max: 100 },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
    },
    matchedEvidence: {
      type: [{ type: String, trim: true, maxlength: 180 }],
      default: [],
    },
  },
  { _id: false, strict: 'throw' },
)

const evidenceSchema = new Schema(
  {
    type: { type: String, required: true, trim: true, maxlength: 50 },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { _id: false, strict: 'throw' },
)

const categorySchema = new Schema(
  {
    code: { type: String, required: true, trim: true, maxlength: 100 },
    label: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { _id: false, strict: 'throw' },
)

const analysisSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    inputType: {
      type: String,
      enum: ['text', 'email', 'screenshot', 'url'],
      required: true,
    },
    redactedInputPreview: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    originalContent: {
      type: String,
      select: false,
      maxlength: 6000,
    },
    saveConsent: {
      type: Boolean,
      default: false,
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    categories: {
      type: [categorySchema],
      default: [],
    },
    riskLevel: {
      type: String,
      enum: [
        'low',
        'medium',
        'high',
        'critical',
        'high_concern',
        'needs_verification',
        'no_strong_warning_signs',
      ],
      required: true,
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    assessment: {
      type: String,
      enum: ['inconclusive', 'suspicious', 'high_risk'],
    },
    indicators: {
      type: [indicatorSchema],
      default: [],
    },
    evidence: {
      type: [evidenceSchema],
      default: [],
    },
    explanation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    uncertainty: {
      type: [{ type: String, trim: true, maxlength: 1000 }],
      default: [],
    },
    recommendedActions: {
      type: [{ type: String, trim: true, maxlength: 1000 }],
      default: [],
    },
    sourceIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'KnowledgeDocument' }],
      default: [],
    },
    modelVersion: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    rulesVersion: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    retentionStatus: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    language: {
      type: String,
      enum: ['en', 'ta'],
      default: 'en',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    strict: 'throw',
  },
)

analysisSchema.index({ ownerId: 1, createdAt: -1 })
analysisSchema.pre('validate', function validateStoredContent() {
  if (this.originalContent !== undefined && this.originalContent !== null) {
    if (!this.saveConsent) {
      this.invalidate(
        'originalContent',
        'Original content requires explicit save consent.',
      )
    }
    if (containsSensitiveCredentials(this.originalContent)) {
      this.invalidate(
        'originalContent',
        'Original content appears to contain a password, code, or payment credential.',
      )
    }
  }

  if (containsSensitiveCredentials(this.redactedInputPreview)) {
    this.invalidate(
      'redactedInputPreview',
      'The saved preview must have sensitive credentials redacted.',
    )
  }
})
analysisSchema.set('toJSON', {
  transform(_document, returnedObject) {
    delete returnedObject.originalContent
    return returnedObject
  },
})
analysisSchema.set('toObject', {
  transform(_document, returnedObject) {
    delete returnedObject.originalContent
    return returnedObject
  },
})

export default mongoose.models.Analysis ??
  mongoose.model('Analysis', analysisSchema, 'analyses')
