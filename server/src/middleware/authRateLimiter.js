const rateLimit = require('express-rate-limit')

function getPositiveInteger(name, fallback) {
  const value = Number(process.env[name])

  return Number.isSafeInteger(value) && value > 0 ? value : fallback
}

const loginRateLimiter = rateLimit({
  handler(_request, response) {
    return response.status(429).json({
      status: 'fail',
      code: 'LOGIN_RATE_LIMITED',
      message: 'Too many sign-in attempts. Please try again later.',
    })
  },
  legacyHeaders: false,
  limit: getPositiveInteger('AUTH_RATE_LIMIT_MAX', 5),
  standardHeaders: true,
  windowMs: getPositiveInteger('AUTH_RATE_LIMIT_WINDOW_MS', 900000),
})

module.exports = loginRateLimiter
