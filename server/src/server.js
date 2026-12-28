import app from './app.js'
import { closeDatabase, connectDatabase } from './config/database.js'
import { config } from './config/env.js'

let server
let isShuttingDown = false

async function shutdown(signal) {
  if (isShuttingDown) {
    return
  }

  isShuttingDown = true
  console.log(`ScamRoute API shutting down (${signal}).`)

  if (!server) {
    await closeDatabase()
    return
  }

  server.close(async (error) => {
    if (error) {
      console.error('The HTTP server did not close cleanly.')
      process.exitCode = 1
    }

    try {
      await closeDatabase()
    } catch {
      console.error('The MongoDB connection did not close cleanly.')
      process.exitCode = 1
    }
  })
}

try {
  await connectDatabase()

  server = app.listen(config.port, () => {
    console.log(`ScamRoute API listening on port ${config.port}.`)
  })

  server.on('error', (error) => {
    console.error(
      `ScamRoute API could not start (${error.code ?? 'unknown error'}).`,
    )
    process.exitCode = 1
    void closeDatabase()
  })

  process.once('SIGINT', () => void shutdown('SIGINT'))
  process.once('SIGTERM', () => void shutdown('SIGTERM'))
} catch {
  console.error(
    'ScamRoute API startup failed because MongoDB is unavailable. Check MONGODB_URI and database availability.',
  )
  try {
    await closeDatabase()
  } catch {
    console.error('The MongoDB connection could not be cleaned up.')
  }
  process.exitCode = 1
}
