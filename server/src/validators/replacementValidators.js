const { body, param, query } = require('express-validator')
const { REPLACEMENT_PRIORITIES, REPLACEMENT_STATUSES } = require('../constants/scheduling')
const validateRequest = require('../middleware/validateRequest')

function onlyFields(allowed) {
  return body().custom((_value, { req }) => {
    const unexpected = Object.keys(req.body || {}).filter((field) => !allowed.includes(field))
    if (unexpected.length) throw new Error(`The following fields are not allowed: ${unexpected.join(', ')}.`)
    return true
  })
}

const requestIdValidator = [param('id').isMongoId().withMessage('Replacement request ID must be valid.'), validateRequest]
const createReplacementValidators = [
  onlyFields(['shiftId', 'reason', 'priority']),
  body('shiftId').isMongoId().withMessage('A valid shift is required.'),
  body('reason').isString().trim().isLength({ min: 5, max: 1000 }).withMessage('Reason must be between 5 and 1000 characters.'),
  body('priority').isIn(Object.values(REPLACEMENT_PRIORITIES)).withMessage('Priority must be Normal or Emergency.'),
  validateRequest,
]
const responseValidators = [
  onlyFields(['response']),
  body('response').isIn(['Accepted', 'Rejected']).withMessage('Response must be Accepted or Rejected.'),
  validateRequest,
]
const decisionValidators = [
  onlyFields(['decision', 'notes']),
  body('decision').isIn(['Approved', 'Rejected']).withMessage('Decision must be Approved or Rejected.'),
  body('notes').optional().isString().trim().isLength({ max: 1000 }),
  validateRequest,
]
const listReplacementValidators = [
  query('status').optional().isIn(Object.values(REPLACEMENT_STATUSES)).withMessage('Status is not valid.'),
  query('q').optional().isString().trim().isLength({ min: 1, max: 100 }),
  validateRequest,
]

module.exports = {
  createReplacementValidators,
  decisionValidators,
  listReplacementValidators,
  requestIdValidator,
  responseValidators,
}
