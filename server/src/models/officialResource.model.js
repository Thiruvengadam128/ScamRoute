import mongoose, { Schema } from 'mongoose'

const isHttpUrl = (value) => {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname)
  } catch {
    return false
  }
}

const officialResourceSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    publisher: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isHttpUrl,
        message: 'Resource URL must use HTTP or HTTPS.',
      },
    },
    jurisdiction: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    resourceType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    lastVerifiedAt: {
      type: Date,
    },
    enabled: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: false,
    strict: 'throw',
  },
)

officialResourceSchema.index({ resourceType: 1, enabled: 1 })

export default mongoose.models.OfficialResource ??
  mongoose.model(
    'OfficialResource',
    officialResourceSchema,
    'officialResources',
  )
