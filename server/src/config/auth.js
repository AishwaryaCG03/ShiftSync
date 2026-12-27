const AppError = require('../utils/AppError')

const AUTH_COOKIE_NAME = 'shiftsync_session'
const AUTH_CSRF_COOKIE_NAME = 'shiftsync_csrf'
const PRE_AUTH_CSRF_COOKIE_NAME = 'shiftsync_pre_auth_csrf'

function getRequiredSecret(name) {
  const value = process.env[name]

  if (!value || value.length < 32) {
    throw new AppError('Authentication is not configured.', 503, undefined, 'AUTH_NOT_CONFIGURED')
  }

  return value
}

function getPositiveInteger(name, fallback) {
  const value = Number(process.env[name])

  return Number.isSafeInteger(value) && value > 0 ? value : fallback
}

function getCookieSettings() {
  const isProduction = process.env.NODE_ENV === 'production'
  const sameSite = (process.env.AUTH_COOKIE_SAME_SITE || 'lax').toLowerCase()
  const secure = isProduction

  if (!['lax', 'strict', 'none'].includes(sameSite) || (sameSite === 'none' && !secure)) {
    throw new AppError('Authentication cookie settings are invalid.', 503, undefined, 'AUTH_NOT_CONFIGURED')
  }

  return {
    httpOnly: true,
    maxAge: getPositiveInteger('AUTH_COOKIE_MAX_AGE_MS', 86400000),
    sameSite,
    secure,
  }
}

function getAuthConfig() {
  return {
    authCookieName: AUTH_COOKIE_NAME,
    authCsrfCookieName: AUTH_CSRF_COOKIE_NAME,
    csrfCookieSecret: getRequiredSecret('CSRF_COOKIE_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
    jwtSecret: getRequiredSecret('JWT_SECRET'),
    preAuthCsrfCookieName: PRE_AUTH_CSRF_COOKIE_NAME,
    rateLimitMax: getPositiveInteger('AUTH_RATE_LIMIT_MAX', 5),
    rateLimitWindowMs: getPositiveInteger('AUTH_RATE_LIMIT_WINDOW_MS', 900000),
  }
}

module.exports = {
  AUTH_COOKIE_NAME,
  AUTH_CSRF_COOKIE_NAME,
  PRE_AUTH_CSRF_COOKIE_NAME,
  getAuthConfig,
  getCookieSettings,
}
