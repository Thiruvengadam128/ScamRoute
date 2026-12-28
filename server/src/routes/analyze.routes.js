import { Router } from 'express'
import { analyzeText } from '../controllers/analyze.controller.js'
import { analyzeUrl } from '../controllers/urlAnalysis.controller.js'
import { authenticateIfSaving } from '../middleware/authenticateIfSaving.js'
import { receiveImage } from '../middleware/receiveImage.js'
import { validateUploadedImage } from '../middleware/validateUploadedImage.js'
import {
  analysisRateLimit,
  ocrRateLimit,
} from '../middleware/rateLimit.js'
import { validateBody } from '../middleware/validate.js'
import { extractImageText } from '../controllers/ocr.controller.js'
import {
  ocrImageSchema,
  textAnalysisSchema,
  urlAnalysisSchema,
} from '../validators/analysis.validators.js'

const router = Router()

router.post(
  '/text',
  analysisRateLimit,
  validateBody(textAnalysisSchema),
  authenticateIfSaving,
  analyzeText,
)
router.post(
  '/url',
  analysisRateLimit,
  validateBody(urlAnalysisSchema),
  authenticateIfSaving,
  analyzeUrl,
)
router.post(
  '/image',
  ocrRateLimit,
  receiveImage,
  validateUploadedImage,
  validateBody(ocrImageSchema),
  extractImageText,
)

export default router
