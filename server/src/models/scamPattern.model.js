import mongoose, { Schema } from 'mongoose'

const scamPatternSchema = new Schema(
  {
    ruleId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    language: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    matchConfig: {
      type: Schema.Types.Mixed,
      required: true,
      validate: {
        validator: (value) =>
          value !== null && typeof value === 'object' && !Array.isArray(value),
        message: 'Match configuration must be an object.',
      },
    },
    severityBand: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    version: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    enabled: {
      type: Boolean,
      default: true,
      required: true,
    },
    reviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: false,
    strict: 'throw',
  },
)

scamPatternSchema.index({ ruleId: 1 }, { unique: true })

export default mongoose.models.ScamPattern ??
  mongoose.model('ScamPattern', scamPatternSchema, 'scamPatterns')
