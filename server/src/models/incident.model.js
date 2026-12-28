import mongoose, { Schema } from 'mongoose'
import { containsSensitiveCredentials } from '../utils/containsSensitiveCredentials.js'

const incidentSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    analysisId: {
      type: Schema.Types.ObjectId,
      ref: 'Analysis',
      required: true,
    },
    exposureState: {
      type: String,
      enum: [
        'received_only',
        'clicked_link',
        'entered_details',
        'shared_otp_pin',
        'transferred_money',
        'installed_app',
        'unsure',
      ],
      required: true,
    },
    userNotesRedacted: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    responseChecklist: {
      type: [{ type: String, trim: true, maxlength: 300 }],
      default: [],
    },
    language: {
      type: String,
      enum: ['en', 'ta'],
      default: 'en',
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
      required: true,
    },
  },
  {
    timestamps: true,
    strict: 'throw',
  },
)

incidentSchema.index({ ownerId: 1, status: 1 })
incidentSchema.index({ ownerId: 1, createdAt: -1 })
incidentSchema.pre('validate', function validateRedactedNotes() {
  if (containsSensitiveCredentials(this.userNotesRedacted)) {
    this.invalidate(
      'userNotesRedacted',
      'Incident notes must not contain passwords, codes, or payment credentials.',
    )
  }
})

export default mongoose.models.Incident ??
  mongoose.model('Incident', incidentSchema, 'incidents')
