import { Router } from 'express'
import {
  createIncident,
  getIncident,
  listIncidents,
  updateIncident,
} from '../controllers/incidents.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { incidentWriteRateLimit } from '../middleware/rateLimit.js'
import { validateBody, validateParams } from '../middleware/validate.js'
import {
  createIncidentSchema,
  incidentStatusSchema,
} from '../validators/incident.validators.js'
import { idParamsSchema } from '../validators/id.validators.js'

const router = Router()

router.use(authenticate)
router.get('/', listIncidents)
router.post(
  '/',
  incidentWriteRateLimit,
  validateBody(createIncidentSchema),
  createIncident,
)
router.get('/:id', validateParams(idParamsSchema), getIncident)
router.patch(
  '/:id',
  incidentWriteRateLimit,
  validateParams(idParamsSchema),
  validateBody(incidentStatusSchema),
  updateIncident,
)

export default router
