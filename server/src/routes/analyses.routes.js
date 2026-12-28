import { Router } from 'express'
import {
  getAnalysis,
  listAnalyses,
} from '../controllers/analyses.controller.js'
import { notImplemented } from '../controllers/notImplemented.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateParams } from '../middleware/validate.js'
import { idParamsSchema } from '../validators/id.validators.js'

const router = Router()

router.use(authenticate)
router.get('/', listAnalyses)
router.get('/:id', validateParams(idParamsSchema), getAnalysis)
router.delete('/:id', validateParams(idParamsSchema), notImplemented('Saved analysis deletion'))

export default router
