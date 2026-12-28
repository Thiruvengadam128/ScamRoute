import { ApiError } from '../utils/ApiError.js'

function validate(schema, source) {
  return (req, res, next) => {
    const result = schema.safeParse(req[source])

    if (!result.success) {
      const details = result.error.issues.map(({ path, message, code }) => ({
        path: path.map(String).join('.'),
        message,
        code,
      }))

      return next(
        new ApiError(
          400,
          'VALIDATION_ERROR',
          'The request contains invalid data.',
          details,
        ),
      )
    }

    req[source] = result.data
    next()
  }
}

export const validateBody = (schema) => validate(schema, 'body')
export const validateParams = (schema) => validate(schema, 'params')
