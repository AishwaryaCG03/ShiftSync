function errorHandler(error, _request, response, _next) {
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

  return response.status(statusCode).json(body)
}

module.exports = errorHandler
