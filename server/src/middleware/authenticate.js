import { findAuthenticatedUser, verifyAccessToken } from '../services/auth.service.js'
import { ApiError } from '../utils/ApiError.js'

export async function authenticate(req, res, next) {
  const authorization = req.get('authorization')
  const match = authorization?.match(/^Bearer ([^\s]+)$/i)

  if (!match) {
    return next(
      new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.'),
    )
  }

  let payload
  try {
    payload = verifyAccessToken(match[1])
  } catch {
    return next(
      new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.'),
    )
  }

  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !Number.isInteger(payload.ver) ||
    payload.ver < 0
  ) {
    return next(
      new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.'),
    )
  }

  const user = await findAuthenticatedUser(payload.sub, payload.ver)
  if (!user) {
    return next(
      new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.'),
    )
  }

  req.user = user
  next()
}
