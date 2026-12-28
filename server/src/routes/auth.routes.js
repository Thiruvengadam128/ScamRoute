import { Router } from 'express'
import {
  getCurrentUser,
  login,
  logout,
  register,
} from '../controllers/auth.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateBody } from '../middleware/validate.js'
import {
  loginSchema,
  registrationSchema,
} from '../validators/auth.validators.js'

const router = Router()

router.post('/register', validateBody(registrationSchema), register)
router.post('/login', validateBody(loginSchema), login)
router.post('/logout', authenticate, logout)
router.get('/me', authenticate, getCurrentUser)

export default router
