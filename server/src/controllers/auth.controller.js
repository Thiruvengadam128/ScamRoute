import {
  authenticateUser,
  createAccessToken,
  registerUser,
  revokeUserTokens,
  serializeUser,
} from '../services/auth.service.js'
import { ApiError } from '../utils/ApiError.js'

export async function register(req, res) {
  const user = await registerUser(req.body)

  res.status(201).json({
    user: serializeUser(user),
    token: createAccessToken(user),
  })
}

export async function login(req, res) {
  const user = await authenticateUser(req.body.email, req.body.password)

  res.status(200).json({
    user: serializeUser(user),
    token: createAccessToken(user),
  })
}

export async function logout(req, res) {
  const revoked = await revokeUserTokens(req.user._id)
  if (!revoked) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.')
  }

  res.status(200).json({ message: 'Logged out successfully.' })
}

export function getCurrentUser(req, res) {
  res.status(200).json({ user: serializeUser(req.user) })
}
