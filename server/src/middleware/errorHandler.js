import { ZodError } from 'zod'
import { ApiError } from '../utils/ApiError.js'

function zodDetails(error) {
  return error.issues.map(({ path, message, code }) => ({
    path: path.map(String).join('.'),
    message,
    code,
  }))
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error)
  }

  let statusCode = 500
  let code = 'INTERNAL_SERVER_ERROR'
  let message = 'An unexpected error occurred.'
  let details

  if (error instanceof ApiError) {
    statusCode = error.statusCode
    code = error.code
    message = error.message
    details = error.details
  } else if (error instanceof ZodError) {
    statusCode = 400
    code = 'VALIDATION_ERROR'
    message = 'The request contains invalid data.'
    details = zodDetails(error)
  } else if (error?.type === 'entity.too.large') {
    statusCode = 413
    code = 'REQUEST_TOO_LARGE'
    message = 'The request body exceeds the allowed size.'
  } else if (error?.code === 11000) {
    statusCode = 409
    code = 'DUPLICATE_RESOURCE'
    message = 'A record with the same unique value already exists.'
  } else if (error instanceof SyntaxError && error.status === 400) {
    statusCode = 400
    code = 'INVALID_JSON'
    message = 'The request body is not valid JSON.'
  }

  const errorResponse = {
    error: {
      code,
      message,
      requestId: req.id,
    },
  }

  if (details !== undefined) {
    errorResponse.error.details = details
  }

  res.status(statusCode).json(errorResponse)
}
