const crypto = require('crypto')
const {
  AUTH_CSRF_COOKIE_NAME,
  PRE_AUTH_CSRF_COOKIE_NAME,
  getAuthConfig,
  getCookieSettings,
} = require('../config/auth')
const AppError = require('../utils/AppError')

function createToken() {
  return crypto.randomBytes(32).toString('base64url')
}

function serializePayload(payload) {
  return Buffer.from(JSON.stringify(payload)).toString('base64url')
}

function deserializePayload(value) {
  try {
    return JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
  } catch (_error) {
    return null
  }
}

function getCsrfCookieOptions() {
  return {
    ...getCookieSettings(),
    signed: true,
  }
}

function issuePreAuthCsrf(response) {
  getAuthConfig()

  const token = createToken()
  response.cookie(
    PRE_AUTH_CSRF_COOKIE_NAME,
    serializePayload({ purpose: 'pre-auth', token }),
    getCsrfCookieOptions(),
  )

  return token
}

function issueAuthenticatedCsrf(response, user, jti) {
  getAuthConfig()

  const token = createToken()
  response.cookie(
    AUTH_CSRF_COOKIE_NAME,
    serializePayload({
      jti,
      token,
      tokenVersion: user.tokenVersion,
      userId: user._id.toString(),
    }),
    getCsrfCookieOptions(),
  )

  return token
}

function clearCsrfCookies(response) {
  const { maxAge: _maxAge, ...settings } = getCsrfCookieOptions()

  response.clearCookie(AUTH_CSRF_COOKIE_NAME, settings)
  response.clearCookie(PRE_AUTH_CSRF_COOKIE_NAME, settings)
}

function getSubmittedToken(request) {
  const token = request.get('X-CSRF-Token')

  return typeof token === 'string' ? token : ''
}

function tokensMatch(left, right) {
  if (!left || !right) {
    return false
  }

  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)

  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer)
}

function getSignedPayload(request, cookieName) {
  const value = request.signedCookies ? request.signedCookies[cookieName] : undefined

  return value ? deserializePayload(value) : null
}

function rejectCsrf(next) {
  return next(
    new AppError(
      'Your security token is missing or expired. Refresh it and try again.',
      403,
      undefined,
      'CSRF_INVALID',
    ),
  )
}

function requirePreAuthCsrf(request, _response, next) {
  const payload = getSignedPayload(request, PRE_AUTH_CSRF_COOKIE_NAME)

  if (payload?.purpose !== 'pre-auth' || !tokensMatch(payload.token, getSubmittedToken(request))) {
    return rejectCsrf(next)
  }

  return next()
}

function requireAuthenticatedCsrf(request, _response, next) {
  const payload = getSignedPayload(request, AUTH_CSRF_COOKIE_NAME)
  const session = request.session
  const user = request.user

  if (
    !payload ||
    !session ||
    !user ||
    payload.userId !== user._id.toString() ||
    payload.tokenVersion !== user.tokenVersion ||
    payload.jti !== session.jti ||
    !tokensMatch(payload.token, getSubmittedToken(request))
  ) {
    return rejectCsrf(next)
  }

  return next()
}

module.exports = {
  clearCsrfCookies,
  issueAuthenticatedCsrf,
  issuePreAuthCsrf,
  requireAuthenticatedCsrf,
  requirePreAuthCsrf,
}
