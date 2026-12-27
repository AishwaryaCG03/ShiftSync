const { body, param, query } = require('express-validator')
const { ACCOUNT_STATUSES } = require('../models/User')
const validateRequest = require('../middleware/validateRequest')

const employeeFields = [
  'fullName',
  'email',
  'password',
  'employeeId',
  'department',
  'designation',
  'skills',
  'maxWeeklyHours',
]

const editableEmployeeFields = [
  'fullName',
  'department',
  'designation',
  'skills',
  'maxWeeklyHours',
]

function onlyFields(allowedFields, requireOne = false) {
  return body().custom((_value, { req }) => {
    const fields = Object.keys(req.body || {})
    const unexpected = fields.filter((field) => !allowedFields.includes(field))

    if (unexpected.length > 0) {
      throw new Error(`The following fields cannot be changed: ${unexpected.join(', ')}.`)
    }

    if (requireOne && fields.length === 0) {
      throw new Error('Provide at least one field to update.')
    }

    return true
  })
}

const commonEmployeeValidators = [
  body('fullName')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Full name must be between 2 and 120 characters.'),
  body('department')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Department is required and cannot exceed 100 characters.'),
  body('designation')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Designation is required and cannot exceed 100 characters.'),
  body('skills').optional().isArray().withMessage('Skills must be an array.'),
  body('skills.*').optional().isString().trim().isLength({ min: 1, max: 80 }),
  body('maxWeeklyHours')
    .optional()
    .isInt({ min: 1, max: 168 })
    .withMessage('Maximum weekly hours must be between 1 and 168.')
    .toInt(),
]

const createEmployeeValidators = [
  onlyFields(employeeFields),
  body('fullName')
    .isString()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Full name must be between 2 and 120 characters.'),
  body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('password')
    .isString()
    .isLength({ min: 12, max: 128 })
    .withMessage('Password must be between 12 and 128 characters.'),
  body('employeeId')
    .isString()
    .trim()
    .isLength({ min: 1, max: 64 })
    .withMessage('Employee ID is required and cannot exceed 64 characters.'),
  body('department')
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Department is required and cannot exceed 100 characters.'),
  body('designation')
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Designation is required and cannot exceed 100 characters.'),
  body('skills').optional().isArray().withMessage('Skills must be an array.'),
  body('skills.*').optional().isString().trim().isLength({ min: 1, max: 80 }),
  body('maxWeeklyHours')
    .optional()
    .isInt({ min: 1, max: 168 })
    .withMessage('Maximum weekly hours must be between 1 and 168.')
    .toInt(),
  validateRequest,
]

const updateEmployeeValidators = [
  onlyFields(editableEmployeeFields, true),
  ...commonEmployeeValidators,
  validateRequest,
]

const employeeIdParamValidator = [
  param('id').isMongoId().withMessage('Employee ID must be a valid record identifier.'),
  validateRequest,
]

const statusValidators = [
  body('status').isIn(Object.values(ACCOUNT_STATUSES)).withMessage('Status must be Active or Inactive.'),
  validateRequest,
]

const listEmployeeValidators = [
  query('q').optional().isString().trim().isLength({ min: 1, max: 100 }),
  query('department').optional().isString().trim().isLength({ min: 1, max: 100 }),
  query('skill').optional().isString().trim().isLength({ min: 1, max: 80 }),
  query('status').optional().isIn(Object.values(ACCOUNT_STATUSES)),
  query('page').optional().isInt({ min: 1, max: 100000 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
]

module.exports = {
  createEmployeeValidators,
  employeeIdParamValidator,
  listEmployeeValidators,
  statusValidators,
  updateEmployeeValidators,
}
