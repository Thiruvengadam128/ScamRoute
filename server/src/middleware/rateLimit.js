import { rateLimit } from 'express-rate-limit'
import { ApiError } from '../utils/ApiError.js'

function createRateLimit(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.method === 'OPTIONS',
    handler: (req, res, next) => {
      next(
        new ApiError(
          429,
          'RATE_LIMITED',
          'Too many requests. Please try again later.',
        ),
      )
    },
  })
}

export const apiRateLimit = createRateLimit(100)
export const analysisRateLimit = createRateLimit(30)
export const ocrRateLimit = createRateLimit(10)
export const knowledgeWriteRateLimit = createRateLimit(5)
export const incidentWriteRateLimit = createRateLimit(20)
