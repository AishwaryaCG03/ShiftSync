const express = require('express')
const {
  createEmployee,
  getEmployee,
  listEmployees,
  updateEmployee,
  updateEmployeeStatus,
} = require('../controllers/userController')
const { changePassword } = require('../controllers/authController')
const {
  requireAuth,
  requirePasswordChangeCompletion,
  requireRole,
} = require('../middleware/authentication')
const { requireAuthenticatedCsrf } = require('../services/csrfService')
const { USER_ROLES } = require('../models/User')
const {
  createEmployeeValidators,
  employeeIdParamValidator,
  listEmployeeValidators,
  statusValidators,
  updateEmployeeValidators,
} = require('../validators/userValidators')
const { changePasswordValidators } = require('../validators/authValidators')

const router = express.Router()

router.patch('/me/password', requireAuth, requireAuthenticatedCsrf, changePasswordValidators, changePassword)

router.use(requireAuth, requirePasswordChangeCompletion, requireRole(USER_ROLES.MANAGER))

router
  .route('/')
  .get(listEmployeeValidators, listEmployees)
  .post(requireAuthenticatedCsrf, createEmployeeValidators, createEmployee)

router.get('/:id', employeeIdParamValidator, getEmployee)
router.patch('/:id/status', employeeIdParamValidator, requireAuthenticatedCsrf, statusValidators, updateEmployeeStatus)
router.patch('/:id', employeeIdParamValidator, requireAuthenticatedCsrf, updateEmployeeValidators, updateEmployee)

module.exports = router
