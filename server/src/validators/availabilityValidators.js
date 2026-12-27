const { body, param, query } = require('express-validator')
const validateRequest = require('../middleware/validateRequest')

function onlyFields(allowed, requireOne = false) {
  return body().custom((_value, { req }) => {
    const fields = Object.keys(req.body || {})
    const unexpected = fields.filter((field) => !allowed.includes(field))
    if (unexpected.length) throw new Error(`The following fields are not allowed: ${unexpected.join(', ')}.`)
    if (requireOne && !fields.length) throw new Error('Provide at least one field to update.')
    return true
  })
}

const availabilityFields = ['date', 'startAt', 'endAt', 'isAllDay', 'note', 'acknowledgeShiftConflicts']
const common = [
  body('date').optional().isISO8601({ strict: true }).withMessage('Date must use YYYY-MM-DD format.'),
  body('startAt').optional().isISO8601().withMessage('Start must be a valid ISO date-time.'),
  body('endAt').optional().isISO8601().withMessage('End must be a valid ISO date-time.'),
  body('isAllDay').optional().isBoolean().toBoolean(),
  body('note').optional().isString().trim().isLength({ max: 500 }),
  body('acknowledgeShiftConflicts').optional().isBoolean().toBoolean(),
]

const createAvailabilityValidators = [
  onlyFields(availabilityFields),
  ...common,
  body().custom((_value, { req }) => {
    if (req.body.isAllDay && !req.body.date) throw new Error('An all-day record requires a date.')
    if (!req.body.isAllDay && (!req.body.startAt || !req.body.endAt)) {
      throw new Error('Provide start and end times for a partial-day record.')
    }
    return true
  }),
  validateRequest,
]

const updateAvailabilityValidators = [onlyFields(availabilityFields, true), ...common, validateRequest]
const availabilityIdValidator = [param('id').isMongoId().withMessage('Availability ID must be valid.'), validateRequest]
const listAvailabilityValidators = [
  query('start').optional().isISO8601(),
  query('end').optional().isISO8601(),
  validateRequest,
]

module.exports = {
  availabilityIdValidator,
  createAvailabilityValidators,
  listAvailabilityValidators,
  updateAvailabilityValidators,
}
