import mongoose, { Schema } from 'mongoose'

const knowledgeChunkSchema = new Schema(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: 'KnowledgeDocument',
      required: true,
    },
    chunkId: {
      type: String,
      trim: true,
      minlength: 64,
      maxlength: 64,
      match: /^[a-f\d]{64}$/iu,
    },
    chunkIndex: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 12000,
    },
    pageOrSection: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    tokenEstimate: {
      type: Number,
      min: 0,
      validate: Number.isInteger,
    },
    embedding: {
      type: [{ type: Number }],
      default: undefined,
      validate: {
        validator: (vector) =>
          vector === undefined ||
          (vector.length > 0 &&
            vector.length <= 4096 &&
            vector.every(Number.isFinite)),
        message: 'Embedding must be a finite vector of at most 4096 values.',
      },
    },
    embeddingModel: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    embeddingVersion: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    embeddingDimensions: {
      type: Number,
      min: 1,
      max: 4096,
      validate: Number.isInteger,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    strict: 'throw',
  },
)

knowledgeChunkSchema.index(
  { documentId: 1, chunkIndex: 1 },
  { unique: true },
)
knowledgeChunkSchema.index(
  { chunkId: 1 },
  { unique: true, partialFilterExpression: { chunkId: { $type: 'string' } } },
)
knowledgeChunkSchema.index({
  embeddingModel: 1,
  embeddingDimensions: 1,
  documentId: 1,
})
knowledgeChunkSchema.pre('validate', function validateEmbeddingMetadata() {
  if (this.embedding !== undefined) {
    if (!this.embeddingModel || !this.embeddingVersion) {
      this.invalidate(
        'embeddingModel',
        'Embedding model and version are required when a vector is stored.',
      )
    }
    if (this.embeddingDimensions !== this.embedding.length) {
      this.invalidate(
        'embeddingDimensions',
        'Embedding dimensions must match the vector length.',
      )
    }
  }
})

export default mongoose.models.KnowledgeChunk ??
  mongoose.model('KnowledgeChunk', knowledgeChunkSchema, 'knowledgeChunks')
