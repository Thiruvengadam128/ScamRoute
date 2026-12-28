import { validateImageFile } from '../services/ocr/imageValidation.js'

export function validateUploadedImage(req, res, next) {
  try {
    validateImageFile(req.file)
    next()
  } catch (error) {
    next(error)
  }
}
