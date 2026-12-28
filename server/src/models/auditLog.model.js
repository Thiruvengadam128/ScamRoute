import mongoose, { Schema } from 'mongoose'

const auditLogSchema = new Schema(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    targetType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    targetId: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
    },
    requestId: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    metadataRedacted: {
      type: Schema.Types.Mixed,
      validate: {
        validator: (value) =>
          value === undefined ||
          (value !== null && typeof value === 'object' && !Array.isArray(value)),
        message: 'Audit metadata must be a redacted object.',
      },
    },
  },
  {
    timestamps: false,
    strict: 'throw',
  },
)

export default mongoose.models.AuditLog ??
  mongoose.model('AuditLog', auditLogSchema, 'auditLogs')
