import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'
import { MAX_IMAGE_BYTES } from '../services/ocr/ocr.constants.js'

const receiveMultipartImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
    fields: 1,
    parts: 2,
    fieldNameSize: 24,
    fieldSize: 2,
  },
}).single('image')

export function receiveImage(req, res, next) {
  receiveMultipartImage(req, res, (error) => {
    if (!error) {
      return next()
    }

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(
          new ApiError(413, 'IMAGE_TOO_LARGE', 'The image must be 5 MB or smaller.'),
        )
      }
      return next(
        new ApiError(
          400,
          'INVALID_IMAGE_UPLOAD',
          'Upload one PNG or JPEG image using the image field.',
        ),
      )
    }

    next(error)
  })
}
