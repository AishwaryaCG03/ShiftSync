const express = require('express')
const {
  cancelReplacementRequest,
  createReplacementRequest,
  decideReplacementRequest,
  getReplacementRequest,
  listIncomingRequests,
  listManagerRequests,
  listMyRequests,
  respondToRequest,
} = require('../controllers/replacementController')
const { USER_ROLES } = require('../models/User')
const { requireAuth, requirePasswordChangeCompletion, requireRole } = require('../middleware/authentication')
const { requireAuthenticatedCsrf } = require('../services/csrfService')
const { createReplacementValidators, decisionValidators, listReplacementValidators, requestIdValidator, responseValidators } = require('../validators/replacementValidators')

const router = express.Router()
router.use(requireAuth, requirePasswordChangeCompletion)
router.get('/mine', listMyRequests)
router.get('/incoming', listIncomingRequests)
router.get('/', requireRole(USER_ROLES.MANAGER), listReplacementValidators, listManagerRequests)
router.post('/', requireRole(USER_ROLES.EMPLOYEE), requireAuthenticatedCsrf, createReplacementValidators, createReplacementRequest)
router.get('/:id', requestIdValidator, getReplacementRequest)
router.post('/:id/respond', requireRole(USER_ROLES.EMPLOYEE), requireAuthenticatedCsrf, requestIdValidator, responseValidators, respondToRequest)
router.patch('/:id/cancel', requireRole(USER_ROLES.EMPLOYEE), requireAuthenticatedCsrf, requestIdValidator, cancelReplacementRequest)
router.patch('/:id/decision', requireRole(USER_ROLES.MANAGER), requireAuthenticatedCsrf, requestIdValidator, decisionValidators, decideReplacementRequest)

module.exports = router
