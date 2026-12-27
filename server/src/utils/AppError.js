class AppError extends Error {
  constructor(message, statusCode = 500, details, code) {
    super(message)

    this.name = 'AppError'
    this.statusCode = statusCode
    this.status = statusCode >= 500 ? 'error' : 'fail'
    this.details = details
    this.code = code

    Error.captureStackTrace(this, this.constructor)
  }
}

module.exports = AppError
