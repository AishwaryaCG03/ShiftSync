function errorHandler(error, _request, response, _next) {
  if (error && error.code === 11000) {
    const fields = Object.keys(error.keyPattern || {})
    const field = fields[0] || 'record'
    const label = field === 'employeeId' ? 'Employee ID' : 'Email'

    return response.status(409).json({
      status: 'fail',
      code: 'DUPLICATE_RESOURCE',
      message: `${label} is already in use.`,
      details: [{ field, message: `${label} must be unique.` }],
    })
  }

  const invalidJson = error instanceof SyntaxError && error.status === 400 && 'body' in error
  const statusCode = invalidJson ? 400 : error.statusCode || error.status || 500
  const message = invalidJson
    ? 'Invalid JSON request body.'
    : statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : error.message || 'Internal server error.'

  const body = {
    status: statusCode >= 500 ? 'error' : 'fail',
    message,
  }

  if (error.details) {
    body.details = error.details
  }

  if (error.code) {
    body.code = error.code
  }

  return response.status(statusCode).json(body)
}

module.exports = errorHandler
