import { ApiError } from '../utils/ApiError.js'

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'FORBIDDEN', 'You are not allowed to access this resource.'),
      )
    }

    next()
  }
}
