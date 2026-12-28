import { Router } from 'express'
import { notImplemented } from '../controllers/notImplemented.controller.js'

const router = Router()

router.post('/feedback', notImplemented('Community feedback'))

export default router
