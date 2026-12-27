const path = require('path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const { connectDatabase } = require('../config/database')
const { USER_ROLES, User } = require('../models/User')

const requiredVariables = [
  'INITIAL_MANAGER_NAME',
  'INITIAL_MANAGER_EMAIL',
  'INITIAL_MANAGER_PASSWORD',
  'INITIAL_MANAGER_EMPLOYEE_ID',
  'INITIAL_MANAGER_DEPARTMENT',
  'INITIAL_MANAGER_DESIGNATION',
]

function getInitialManagerConfiguration() {
  const missing = requiredVariables.filter((name) => !process.env[name])

  if (missing.length > 0) {
    throw new Error('Initial Manager configuration is incomplete.')
  }

  if (process.env.INITIAL_MANAGER_PASSWORD.length < 12) {
    throw new Error('Initial Manager password does not meet the minimum security requirement.')
  }

  return {
    department: process.env.INITIAL_MANAGER_DEPARTMENT,
    designation: process.env.INITIAL_MANAGER_DESIGNATION,
    email: process.env.INITIAL_MANAGER_EMAIL.toLowerCase(),
    employeeId: process.env.INITIAL_MANAGER_EMPLOYEE_ID.toUpperCase(),
    fullName: process.env.INITIAL_MANAGER_NAME,
    password: process.env.INITIAL_MANAGER_PASSWORD,
  }
}

async function seedInitialManager() {
  const configuration = getInitialManagerConfiguration()
  const database = await connectDatabase()

  if (database.status !== 'connected') {
    throw new Error('A database connection is required before seeding the initial Manager.')
  }

  const existing = await User.findOne({
    $or: [{ email: configuration.email }, { employeeId: configuration.employeeId }],
  })

  if (existing) {
    if (existing.role === USER_ROLES.MANAGER) {
      console.info('Initial Manager already exists; no credentials were changed.')
      return
    }

    throw new Error('The configured Manager identity conflicts with an existing Employee.')
  }

  const passwordHash = await bcrypt.hash(configuration.password, 12)
  await User.create({
    ...configuration,
    mustChangePassword: false,
    passwordHash,
    role: USER_ROLES.MANAGER,
  })

  console.info('Initial Manager created.')
}

seedInitialManager()
  .catch(() => {
    console.error('Initial Manager seed failed.')
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  })
