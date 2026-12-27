const { AUTH_COOKIE_NAME } = require('../config/auth')
const { ACCOUNT_STATUSES, User } = require('../models/User')
const { verifySessionToken } = require('../services/sessionService')
const AppError = require('../utils/AppError')

async function getCurrentSession(request) {
  const token = request.cookies ? request.cookies[AUTH_COOKIE_NAME] : undefined

  if (!token) {
    throw new AppError('Authentication is required.', 401, undefined, 'AUTH_REQUIRED')
  }

  const payload = verifySessionToken(token)
  const user = await User.findById(payload.sub).select('+tokenVersion')

  if (!user) {
    throw new AppError('Your session is no longer valid. Please sign in again.', 401, undefined, 'INVALID_SESSION')
  }

  if (user.status !== ACCOUNT_STATUSES.ACTIVE) {
    throw new AppError('This account is inactive.', 403, undefined, 'ACCOUNT_INACTIVE')
  }

  if (user.tokenVersion !== payload.tokenVersion) {
    throw new AppError('Your session has been revoked. Please sign in again.', 401, undefined, 'SESSION_REVOKED')
  }

  return {
    jti: payload.jti,
    tokenVersion: payload.tokenVersion,
    user,
  }
}

async function requireAuth(request, _response, next) {
  try {
    const session = await getCurrentSession(request)
    request.user = session.user
    request.session = session
    return next()
  } catch (error) {
    return next(error)
  }
}

async function optionalAuth(request, _response, next) {
  const token = request.cookies ? request.cookies[AUTH_COOKIE_NAME] : undefined

  if (!token) {
    return next()
  }

  try {
    const session = await getCurrentSession(request)
    request.user = session.user
    request.session = session
  } catch (_error) {
    // An invalid session receives a pre-auth token; the following /auth/me call reports its invalid state.
  }

  return next()
}

function requireRole(...roles) {
  return function checkRole(request, _response, next) {
    if (!request.user || !roles.includes(request.user.role)) {
      return next(new AppError('You are not authorized to perform this action.', 403, undefined, 'FORBIDDEN'))
    }

    return next()
  }
}

function requirePasswordChangeCompletion(request, _response, next) {
  if (request.user?.mustChangePassword) {
    return next(
      new AppError(
        'You must change your temporary password before using this feature.',
        403,
        undefined,
        'PASSWORD_CHANGE_REQUIRED',
      ),
    )
  }

  return next()
}

module.exports = {
  optionalAuth,
  requireAuth,
  requirePasswordChangeCompletion,
  requireRole,
}
