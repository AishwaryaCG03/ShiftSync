const express = require('express')
const {
  getCsrfToken,
  getCurrentUser,
  login,
  logout,
} = require('../controllers/authController')
const { optionalAuth, requireAuth } = require('../middleware/authentication')
const loginRateLimiter = require('../middleware/authRateLimiter')
const { requireAuthenticatedCsrf, requirePreAuthCsrf } = require('../services/csrfService')
const { loginValidators } = require('../validators/authValidators')

const router = express.Router()

router.get('/csrf', optionalAuth, getCsrfToken)
router.post('/login', loginRateLimiter, requirePreAuthCsrf, loginValidators, login)
router.get('/me', requireAuth, getCurrentUser)
router.post('/logout', requireAuth, requireAuthenticatedCsrf, logout)

module.exports = router
