import { Router } from 'express'
import {
  ingestKnowledgeDocument,
  listKnowledgeDocuments,
  reindexKnowledgeDocument,
  updateKnowledgeVerification,
} from '../controllers/admin.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { receiveKnowledgeDocument } from '../middleware/receiveKnowledgeDocument.js'
import { requireRole } from '../middleware/requireRole.js'
import { knowledgeWriteRateLimit } from '../middleware/rateLimit.js'
import { validateBody, validateParams } from '../middleware/validate.js'
import { idParamsSchema } from '../validators/id.validators.js'
import {
  knowledgeIngestionSchema,
  knowledgeVerificationSchema,
} from '../validators/knowledge.validators.js'
import { notImplemented } from '../controllers/notImplemented.controller.js'

const router = Router()

router.use(authenticate)
router.get(
  '/knowledge',
  requireRole('knowledge_curator', 'platform_admin'),
  listKnowledgeDocuments,
)
router.post(
  '/knowledge',
  requireRole('knowledge_curator', 'platform_admin'),
  knowledgeWriteRateLimit,
  receiveKnowledgeDocument,
  validateBody(knowledgeIngestionSchema),
  ingestKnowledgeDocument,
)
router.patch(
  '/knowledge/:id/verification',
  requireRole('knowledge_curator', 'platform_admin'),
  knowledgeWriteRateLimit,
  validateParams(idParamsSchema),
  validateBody(knowledgeVerificationSchema),
  updateKnowledgeVerification,
)
router.post(
  '/knowledge/:id/reindex',
  requireRole('knowledge_curator', 'platform_admin'),
  knowledgeWriteRateLimit,
  validateParams(idParamsSchema),
  reindexKnowledgeDocument,
)
router.get(
  '/overview',
  requireRole('platform_admin'),
  notImplemented('Admin overview'),
)

export default router
