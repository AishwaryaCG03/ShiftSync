const { validationResult } = require('express-validator')
const AppError = require('../utils/AppError')

function validateRequest(request, _response, next) {
  const errors = validationResult(request)

  if (!errors.isEmpty()) {
    return next(
      new AppError(
        'Request validation failed.',
        422,
        errors.array().map(({ location, msg, path }) => ({
          field: path,
          location,
          message: msg,
        })),
      ),
    )
  }

  return next()
}

module.exports = validateRequest
