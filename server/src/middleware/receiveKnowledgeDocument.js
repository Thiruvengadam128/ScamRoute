import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'
import { MAX_KNOWLEDGE_DOCUMENT_BYTES } from '../services/rag/document-extraction.service.js'

const receiveMultipartDocument = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_KNOWLEDGE_DOCUMENT_BYTES,
    files: 1,
    fields: 4,
    parts: 5,
    fieldNameSize: 32,
    fieldSize: 2048,
  },
}).single('document')

export function receiveKnowledgeDocument(req, res, next) {
  receiveMultipartDocument(req, res, (error) => {
    if (!error) return next()

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(
          new ApiError(
            413,
            'DOCUMENT_TOO_LARGE',
            'Documents must be 10 MB or smaller.',
          ),
        )
      }
      return next(
        new ApiError(
          400,
          'INVALID_DOCUMENT_UPLOAD',
          'Upload one PDF, TXT, or HTML file using the document field.',
        ),
      )
    }

    next(error)
  })
}
