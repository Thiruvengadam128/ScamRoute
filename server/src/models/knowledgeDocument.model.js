import mongoose, { Schema } from 'mongoose'

const isHttpUrl = (value) => {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname)
  } catch {
    return false
  }
}

const knowledgeDocumentSchema = new Schema(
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
    sourceUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isHttpUrl,
        message: 'Source URL must use HTTP or HTTPS.',
      },
    },
    jurisdiction: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    language: {
      type: String,
      enum: ['en', 'ta'],
      required: true,
    },
    publicationDate: {
      type: Date,
    },
    retrievedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    ingestedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    lastVerifiedAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['pending', 'processed', 'failed', 'archived'],
      default: 'pending',
      required: true,
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'verified', 'rejected'],
      default: 'unverified',
      required: true,
    },
    fileType: {
      type: String,
      enum: ['pdf', 'txt', 'html'],
    },
    checksum: {
      type: String,
      trim: true,
      maxlength: 256,
    },
    curatorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: false,
    strict: 'throw',
    collection: 'knowledgeDocuments',
  },
)

knowledgeDocumentSchema.index(
  { checksum: 1 },
  {
    unique: true,
    partialFilterExpression: { checksum: { $type: 'string' } },
  },
)
knowledgeDocumentSchema.index({ status: 1, verificationStatus: 1 })

export default mongoose.models.KnowledgeDocument ??
  mongoose.model(
    'KnowledgeDocument',
    knowledgeDocumentSchema,
    'knowledgeDocuments',
  )
