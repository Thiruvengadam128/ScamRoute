import mongoose, { Schema } from 'mongoose'
import { containsSensitiveCredentials } from '../utils/containsSensitiveCredentials.js'

const reportSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    analysisId: {
      type: Schema.Types.ObjectId,
      ref: 'Analysis',
      default: null,
    },
    rating: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    reasonCode: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    commentRedacted: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    reviewStatus: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
      default: 'pending_review',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    strict: 'throw',
  },
)

reportSchema.pre('validate', function validateRedactedComment() {
  if (containsSensitiveCredentials(this.commentRedacted)) {
    this.invalidate(
      'commentRedacted',
      'Report comments must not contain passwords, codes, or payment credentials.',
    )
  }
})

export default mongoose.models.Report ??
  mongoose.model('Report', reportSchema, 'reports')
