import mongoose from 'mongoose'
import { ApiError } from '../utils/ApiError.js'

export function requireOwnerId(ownerId) {
  if (!mongoose.isObjectIdOrHexString(ownerId)) {
    throw new ApiError(400, 'INVALID_OWNER_ID', 'A valid owner ID is required.')
  }

  return ownerId
}
