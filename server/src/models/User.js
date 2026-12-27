const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

const USER_ROLES = Object.freeze({
  MANAGER: 'Manager',
  EMPLOYEE: 'Employee',
})

const ACCOUNT_STATUSES = Object.freeze({
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
})

function normalizeSkills(skills) {
  if (!Array.isArray(skills)) {
    return []
  }

  return [...new Set(skills.map((skill) => String(skill).trim()).filter(Boolean))]
}

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Full name must contain at least 2 characters.'],
      maxlength: [120, 'Full name cannot exceed 120 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      index: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required.'],
      unique: true,
      index: true,
      trim: true,
      uppercase: true,
      maxlength: [64, 'Employee ID cannot exceed 64 characters.'],
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
      default: USER_ROLES.EMPLOYEE,
      immutable: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required.'],
      trim: true,
      maxlength: [100, 'Department cannot exceed 100 characters.'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required.'],
      trim: true,
      maxlength: [100, 'Designation cannot exceed 100 characters.'],
    },
    skills: {
      type: [String],
      default: [],
      set: normalizeSkills,
    },
    maxWeeklyHours: {
      type: Number,
      default: 40,
      min: [1, 'Maximum weekly hours must be at least 1.'],
      max: [168, 'Maximum weekly hours cannot exceed 168.'],
    },
    status: {
      type: String,
      enum: Object.values(ACCOUNT_STATUSES),
      default: ACCOUNT_STATUSES.ACTIVE,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, returned) {
        delete returned.passwordHash
        delete returned.tokenVersion
        delete returned.__v
        return returned
      },
    },
  },
)

userSchema.index({ role: 1, status: 1, department: 1 })
userSchema.index({ skills: 1 })

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash)
}

userSchema.methods.toSafeObject = function toSafeObject() {
  const user = this.toObject()

  delete user.passwordHash
  delete user.tokenVersion
  delete user.__v

  return user
}

module.exports = {
  ACCOUNT_STATUSES,
  USER_ROLES,
  User: mongoose.models.User || mongoose.model('User', userSchema),
}
