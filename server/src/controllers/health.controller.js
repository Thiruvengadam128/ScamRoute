import { getDatabaseStatus } from '../config/database.js'

export function getHealth(req, res) {
  const databaseStatus = getDatabaseStatus()
  const isHealthy = databaseStatus === 'connected'

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    application: 'ScamRoute',
    timestamp: new Date().toISOString(),
    apiVersion: 'v1',
    dependencies: {
      mongodb: databaseStatus,
    },
  })
}
