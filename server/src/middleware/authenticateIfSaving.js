import { authenticate } from './authenticate.js'

export function authenticateIfSaving(req, res, next) {
  if (!req.body.saveConsent) {
    return next()
  }

  return authenticate(req, res, next)
}
