import mongoose from 'mongoose'
import { config } from './env.js'

export async function connectDatabase(
  uri = config.mongodbUri,
  mongooseClient = mongoose,
  options = {},
) {
  try {
    await mongooseClient.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      ...options,
    })
    console.info(
      `MongoDB connected to database "${mongooseClient.connection.name}".`,
    )
    return mongooseClient.connection
  } catch (error) {
    console.error(
      `MongoDB connection failed (${error.name ?? 'Error'}). Check MONGODB_URI and database availability.`,
    )
    throw error
  }
}

export async function closeDatabase(mongooseClient = mongoose) {
  const wasConnected = mongooseClient.connection.readyState === 1
  await mongooseClient.disconnect()

  if (wasConnected) {
    console.info('MongoDB connection closed.')
  }
}

export function getDatabaseStatus(mongooseClient = mongoose) {
  return mongooseClient.connection.readyState === 1
    ? 'connected'
    : 'disconnected'
}
