const express = require('express')
const { cancelShift, createShift, getShift, listShiftCandidates, listShifts, updateShift } = require('../controllers/shiftController')
const { USER_ROLES } = require('../models/User')
const { requireAuth, requirePasswordChangeCompletion, requireRole } = require('../middleware/authentication')
const { requireAuthenticatedCsrf } = require('../services/csrfService')
const { createShiftValidators, listShiftValidators, shiftIdValidator, updateShiftValidators } = require('../validators/shiftValidators')

const router = express.Router()

router.use(requireAuth, requirePasswordChangeCompletion)
router.get('/', listShiftValidators, listShifts)
router.get('/:id', shiftIdValidator, getShift)
router.get('/:id/candidates', requireRole(USER_ROLES.MANAGER), shiftIdValidator, listShiftCandidates)
router.post('/', requireRole(USER_ROLES.MANAGER), requireAuthenticatedCsrf, createShiftValidators, createShift)
router.patch('/:id', requireRole(USER_ROLES.MANAGER), requireAuthenticatedCsrf, shiftIdValidator, updateShiftValidators, updateShift)
router.patch('/:id/cancel', requireRole(USER_ROLES.MANAGER), requireAuthenticatedCsrf, shiftIdValidator, cancelShift)

module.exports = router
