import { Router } from 'express'
import { notImplemented } from '../controllers/notImplemented.controller.js'

const router = Router()

router.get('/', notImplemented('Official resources'))
router.get('/learn', notImplemented('Learning content'))

export default router
