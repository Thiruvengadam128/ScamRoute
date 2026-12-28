import mongoose, { Schema } from 'mongoose'

const userSchema = new Schema(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: {
      type: String,
      select: false,
      minlength: 20,
      match: /^\$(?:2[aby]|argon2(?:id|i|d))\$/,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'knowledge_curator', 'platform_admin'],
      default: 'user',
      required: true,
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'ta'],
      default: 'en',
      required: true,
    },
    deletionRequestedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    strict: 'throw',
  },
)

userSchema.index({ email: 1 }, { unique: true })
userSchema.set('toJSON', {
  transform(_document, returnedObject) {
    delete returnedObject.passwordHash
    return returnedObject
  },
})
userSchema.set('toObject', {
  transform(_document, returnedObject) {
    delete returnedObject.passwordHash
    return returnedObject
  },
})

export default mongoose.models.User ??
  mongoose.model('User', userSchema, 'users')
