import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { config } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import { apiRateLimit } from './middleware/rateLimit.js'
import { requestId } from './middleware/requestId.js'
import { ApiError } from './utils/ApiError.js'
import apiRoutes from './routes/api.routes.js'

const app = express()
const allowedClientOrigins = new Set([config.clientUrl])
if (config.environment !== 'production') {
  const configuredOrigin = new URL(config.clientUrl)
  if (['localhost', '127.0.0.1'].includes(configuredOrigin.hostname)) {
    configuredOrigin.hostname =
      configuredOrigin.hostname === 'localhost' ? '127.0.0.1' : 'localhost'
    allowedClientOrigins.add(configuredOrigin.origin)
  }
}

app.disable('x-powered-by')
app.use(requestId)
app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedClientOrigins.has(origin)) {
        return callback(null, true)
      }

      callback(
        new ApiError(
          403,
          'CORS_ORIGIN_DENIED',
          'This origin is not allowed to access the API.',
        ),
      )
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    exposedHeaders: ['X-Request-Id'],
  }),
)
app.use('/api', apiRateLimit)
app.use(express.json({ limit: '16kb', strict: true }))
app.use('/api', apiRoutes)
app.use(notFound)
app.use(errorHandler)

export default app
