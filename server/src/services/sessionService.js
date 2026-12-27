const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const {
  AUTH_COOKIE_NAME,
  getAuthConfig,
  getCookieSettings,
} = require('../config/auth')
const AppError = require('../utils/AppError')

function createSessionId() {
  return crypto.randomBytes(32).toString('base64url')
}

function createSessionToken(user) {
  const { jwtExpiresIn, jwtSecret } = getAuthConfig()
  const jti = createSessionId()
  const token = jwt.sign(
    {
      tokenVersion: user.tokenVersion,
    },
    jwtSecret,
    {
      expiresIn: jwtExpiresIn,
      jwtid: jti,
      subject: user._id.toString(),
    },
  )

  return { jti, token }
}

function verifySessionToken(token) {
  try {
    const { jwtSecret } = getAuthConfig()
    const payload = jwt.verify(token, jwtSecret)

    if (!payload.sub || !payload.jti || !Number.isInteger(payload.tokenVersion)) {
      throw new AppError('Your session is invalid. Please sign in again.', 401, undefined, 'INVALID_SESSION')
    }

    return payload
  } catch (error) {
    if (error instanceof AppError) {
      throw error
    }

    throw new AppError('Your session is invalid or expired. Please sign in again.', 401, undefined, 'INVALID_SESSION')
  }
}

function setSessionCookie(response, token) {
  response.cookie(AUTH_COOKIE_NAME, token, getCookieSettings())
}

function clearSessionCookie(response) {
  const { maxAge: _maxAge, ...settings } = getCookieSettings()

  response.clearCookie(AUTH_COOKIE_NAME, settings)
}

module.exports = {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
  verifySessionToken,
}
