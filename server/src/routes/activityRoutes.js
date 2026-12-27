const express = require('express')
const { listActivities } = require('../controllers/activityController')
const { USER_ROLES } = require('../models/User')
const { requireAuth, requirePasswordChangeCompletion, requireRole } = require('../middleware/authentication')

const router = express.Router()
router.use(requireAuth, requirePasswordChangeCompletion, requireRole(USER_ROLES.MANAGER))
router.get('/', listActivities)
module.exports = router
