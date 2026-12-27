const { body, param, query } = require('express-validator')
const { SHIFT_STATUSES, SHIFT_TYPES } = require('../constants/scheduling')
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

const shiftFields = ['employeeId', 'shiftType', 'date', 'startAt', 'endAt', 'department', 'requiredSkills', 'workLocation', 'notes']

const common = [
  body('employeeId').optional().isMongoId().withMessage('Employee must be a valid record identifier.'),
  body('shiftType').optional().isIn(Object.values(SHIFT_TYPES)).withMessage('A valid shift type is required.'),
  body('date').optional().isISO8601({ strict: true }).withMessage('Date must use YYYY-MM-DD format.'),
  body('startAt').optional().isISO8601().withMessage('Start time must be a valid ISO date-time.'),
  body('endAt').optional().isISO8601().withMessage('End time must be a valid ISO date-time.'),
  body('department').optional().isString().trim().isLength({ min: 1, max: 100 }),
  body('requiredSkills').optional().isArray().withMessage('Required skills must be an array.'),
  body('requiredSkills.*').optional().isString().trim().isLength({ min: 1, max: 80 }),
  body('workLocation').optional().isString().trim().isLength({ min: 1, max: 160 }),
  body('notes').optional().isString().trim().isLength({ max: 1000 }),
]

const createShiftValidators = [
  onlyFields(shiftFields),
  ...common,
  body('employeeId').isMongoId().withMessage('Employee is required.'),
  body('shiftType').isIn(Object.values(SHIFT_TYPES)).withMessage('A valid shift type is required.'),
  body('department').isString().trim().isLength({ min: 1, max: 100 }),
  body('workLocation').isString().trim().isLength({ min: 1, max: 160 }),
  body().custom((_value, { req }) => {
    const isPresetWithDate = req.body.date && req.body.shiftType !== SHIFT_TYPES.CUSTOM
    if (!isPresetWithDate && (!req.body.startAt || !req.body.endAt)) {
      throw new Error('Provide a preset date or both start and end times.')
    }
    return true
  }),
  validateRequest,
]

const updateShiftValidators = [onlyFields(shiftFields, true), ...common, validateRequest]

const shiftIdValidator = [param('id').isMongoId().withMessage('Shift ID must be a valid record identifier.'), validateRequest]

const listShiftValidators = [
  query('employeeId').optional().isMongoId(),
  query('department').optional().isString().trim().isLength({ min: 1, max: 100 }),
  query('shiftType').optional().isIn(Object.values(SHIFT_TYPES)),
  query('status').optional().isIn(Object.values(SHIFT_STATUSES)),
  query('start').optional().isISO8601(),
  query('end').optional().isISO8601(),
  validateRequest,
]

module.exports = { createShiftValidators, listShiftValidators, shiftIdValidator, updateShiftValidators }
