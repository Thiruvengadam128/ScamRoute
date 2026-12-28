import { Router } from 'express'
import { notImplemented } from '../controllers/notImplemented.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateParams } from '../middleware/validate.js'
import { idParamsSchema } from '../validators/id.validators.js'

const router = Router()

router.use(authenticate)
router.post('/', notImplemented('Incident records'))
router.patch('/:id', validateParams(idParamsSchema), notImplemented('Incident updates'))

export default router
