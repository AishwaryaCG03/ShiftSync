const express = require('express')
const { createAvailability, deleteAvailability, listAvailability, updateAvailability } = require('../controllers/availabilityController')
const { requireAuth, requirePasswordChangeCompletion } = require('../middleware/authentication')
const { requireAuthenticatedCsrf } = require('../services/csrfService')
const {
  availabilityIdValidator,
  createAvailabilityValidators,
  listAvailabilityValidators,
  updateAvailabilityValidators,
} = require('../validators/availabilityValidators')

const router = express.Router()

router.use(requireAuth, requirePasswordChangeCompletion)
router.get('/', listAvailabilityValidators, listAvailability)
router.post('/', requireAuthenticatedCsrf, createAvailabilityValidators, createAvailability)
router.patch('/:id', requireAuthenticatedCsrf, availabilityIdValidator, updateAvailabilityValidators, updateAvailability)
router.delete('/:id', requireAuthenticatedCsrf, availabilityIdValidator, deleteAvailability)

module.exports = router
