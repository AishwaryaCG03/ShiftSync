const express = require('express')
const { employeeDashboard, managerDashboard } = require('../controllers/dashboardController')
const { USER_ROLES } = require('../models/User')
const { requireAuth, requirePasswordChangeCompletion, requireRole } = require('../middleware/authentication')

const router = express.Router()
router.use(requireAuth, requirePasswordChangeCompletion)
router.get('/manager', requireRole(USER_ROLES.MANAGER), managerDashboard)
router.get('/employee', requireRole(USER_ROLES.EMPLOYEE), employeeDashboard)
module.exports = router
