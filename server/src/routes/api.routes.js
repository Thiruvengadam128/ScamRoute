import { Router } from 'express'
import adminRoutes from './admin.routes.js'
import analysesRoutes from './analyses.routes.js'
import analyzeRoutes from './analyze.routes.js'
import aiRoutes from './ai.routes.js'
import authRoutes from './auth.routes.js'
import communityRoutes from './community.routes.js'
import healthRoutes from './health.routes.js'
import incidentsRoutes from './incidents.routes.js'
import resourcesRoutes from './resources.routes.js'
import usersRoutes from './users.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/ai', aiRoutes)
router.use('/users', usersRoutes)
router.use('/analyze', analyzeRoutes)
router.use('/analyses', analysesRoutes)
router.use('/incidents', incidentsRoutes)
router.use('/resources', resourcesRoutes)
router.use('/community', communityRoutes)
router.use('/admin', adminRoutes)

export default router
