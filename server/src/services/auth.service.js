import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { config } from '../config/env.js'
import { User } from '../models/index.js'
import { ApiError } from '../utils/ApiError.js'

const TOKEN_ISSUER = 'scamroute-api'
const TOKEN_AUDIENCE = 'scamroute-client'
const BCRYPT_ROUNDS = 12

export function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.displayName,
    email: user.email,
    role: user.role,
    preferredLanguage: user.preferredLanguage,
    createdAt: user.createdAt,
  }
}

export function createAccessToken(user) {
  return jwt.sign(
    { ver: user.tokenVersion ?? 0 },
    config.jwtSecret,
    {
      algorithm: 'HS256',
      audience: TOKEN_AUDIENCE,
      expiresIn: '1h',
      issuer: TOKEN_ISSUER,
      subject: user._id.toString(),
    },
  )
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret, {
    algorithms: ['HS256'],
    audience: TOKEN_AUDIENCE,
    issuer: TOKEN_ISSUER,
  })
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  try {
    return await User.create({
      displayName: name,
      email,
      passwordHash,
    })
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.email) {
      throw new ApiError(
        409,
        'EMAIL_ALREADY_REGISTERED',
        'An account with this email address already exists.',
      )
    }

    throw error
  }
}

export async function authenticateUser(email, password) {
  const user = await User.findOne({ email }).select('+passwordHash')
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
  }

  return user
}

export async function findAuthenticatedUser(userId, tokenVersion) {
  const user = await User.findById(userId)
  if (!user || (user.tokenVersion ?? 0) !== tokenVersion) {
    return null
  }

  return user
}

export async function revokeUserTokens(userId) {
  const result = await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } })
  return result.matchedCount === 1
}
