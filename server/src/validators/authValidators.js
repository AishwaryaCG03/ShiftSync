const { body } = require('express-validator')
const validateRequest = require('../middleware/validateRequest')

const passwordRule = body('password')
  .isString()
  .withMessage('Password is required.')
  .isLength({ min: 12, max: 128 })
  .withMessage('Password must be between 12 and 128 characters.')

const loginValidators = [
  body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  passwordRule,
  validateRequest,
]

const changePasswordValidators = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required.'),
  body('newPassword')
    .isString()
    .isLength({ min: 12, max: 128 })
    .withMessage('New password must be between 12 and 128 characters.'),
  validateRequest,
]

module.exports = {
  changePasswordValidators,
  loginValidators,
}
