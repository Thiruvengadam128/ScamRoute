import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { notImplemented } from '../controllers/notImplemented.controller.js'

const router = Router()

router.use(authenticate)
router.get('/me', notImplemented('User profiles'))
router.patch('/me', notImplemented('User profile updates'))
router.delete('/me', notImplemented('Account deletion'))

export default router
