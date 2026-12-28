import { ApiError } from '../../utils/ApiError.js'
import { MAX_IMAGE_BYTES } from './ocr.constants.js'

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export function detectImageMimeType(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return null
  }
  if (buffer.length >= pngSignature.length && buffer.subarray(0, 8).equals(pngSignature)) {
    return 'image/png'
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg'
  }
  return null
}

export function validateImageFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new ApiError(400, 'IMAGE_REQUIRED', 'Choose a non-empty PNG or JPEG image.')
  }

  if (file.buffer.length > MAX_IMAGE_BYTES) {
    throw new ApiError(413, 'IMAGE_TOO_LARGE', 'The image must be 5 MB or smaller.')
  }

  const detectedMimeType = detectImageMimeType(file.buffer)
  if (!detectedMimeType || detectedMimeType !== file.mimetype) {
    throw new ApiError(
      400,
      'INVALID_IMAGE_TYPE',
      'The uploaded file is not a valid PNG or JPEG image.',
    )
  }

  return detectedMimeType
}
