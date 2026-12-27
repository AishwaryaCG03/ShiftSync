const express = require('express')
const { listNotifications, markAllRead, markRead } = require('../controllers/notificationController')
const { requireAuth, requirePasswordChangeCompletion } = require('../middleware/authentication')
const { requireAuthenticatedCsrf } = require('../services/csrfService')
const { param } = require('express-validator')
const validateRequest = require('../middleware/validateRequest')

const router = express.Router()
router.use(requireAuth, requirePasswordChangeCompletion)
router.get('/', listNotifications)
router.patch('/read-all', requireAuthenticatedCsrf, markAllRead)
router.patch('/:id/read', requireAuthenticatedCsrf, [param('id').isMongoId(), validateRequest], markRead)
module.exports = router
