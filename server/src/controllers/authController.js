const bcrypt = require('bcryptjs')
const { ACCOUNT_STATUSES, User } = require('../models/User')
const {
  clearCsrfCookies,
  issueAuthenticatedCsrf,
  issuePreAuthCsrf,
} = require('../services/csrfService')
const {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
} = require('../services/sessionService')
const AppError = require('../utils/AppError')

async function issueLoginSession(response, user) {
  const { jti, token } = createSessionToken(user)

  clearCsrfCookies(response)
  setSessionCookie(response, token)

  return issueAuthenticatedCsrf(response, user, jti)
}

function getCsrfToken(request, response) {
  const csrfToken = request.user
    ? issueAuthenticatedCsrf(response, request.user, request.session.jti)
    : issuePreAuthCsrf(response)

  return response.status(200).json({ csrfToken })
}

async function login(request, response, next) {
  try {
    const email = request.body.email.toLowerCase()
    const user = await User.findOne({ email }).select('+passwordHash +tokenVersion')

    if (!user || !(await user.comparePassword(request.body.password))) {
      throw new AppError('Email or password is incorrect.', 401, undefined, 'INVALID_CREDENTIALS')
    }

    if (user.status !== ACCOUNT_STATUSES.ACTIVE) {
      throw new AppError('This account is inactive.', 403, undefined, 'ACCOUNT_INACTIVE')
    }

    const csrfToken = await issueLoginSession(response, user)

    return response.status(200).json({
      csrfToken,
      user: user.toSafeObject(),
    })
  } catch (error) {
    return next(error)
  }
}

async function logout(request, response, next) {
  try {
    request.user.tokenVersion += 1
    await request.user.save()

    clearSessionCookie(response)
    clearCsrfCookies(response)

    return response.status(204).send()
  } catch (error) {
    return next(error)
  }
}

function getCurrentUser(request, response) {
  return response.status(200).json({ user: request.user.toSafeObject() })
}

async function changePassword(request, response, next) {
  try {
    const user = await User.findById(request.user._id).select('+passwordHash +tokenVersion')

    if (!user || !(await user.comparePassword(request.body.currentPassword))) {
      throw new AppError('Current password is incorrect.', 400, undefined, 'INCORRECT_CURRENT_PASSWORD')
    }

    if (await bcrypt.compare(request.body.newPassword, user.passwordHash)) {
      throw new AppError('Choose a password that differs from your current password.', 400, undefined, 'PASSWORD_REUSED')
    }

    user.passwordHash = await bcrypt.hash(request.body.newPassword, 12)
    user.mustChangePassword = false
    user.tokenVersion += 1
    await user.save()

    const csrfToken = await issueLoginSession(response, user)

    return response.status(200).json({
      csrfToken,
      message: 'Password changed successfully.',
      user: user.toSafeObject(),
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  changePassword,
  getCsrfToken,
  getCurrentUser,
  login,
  logout,
}
