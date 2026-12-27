const bcrypt = require('bcryptjs')
const { matchedData } = require('express-validator')
const { ACCOUNT_STATUSES, USER_ROLES, User } = require('../models/User')
const AppError = require('../utils/AppError')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getEmployeeQuery(id) {
  return {
    _id: id,
    role: USER_ROLES.EMPLOYEE,
  }
}

async function createEmployee(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['body'] })
    const passwordHash = await bcrypt.hash(data.password, 12)
    const employee = await User.create({
      department: data.department,
      designation: data.designation,
      email: data.email,
      employeeId: data.employeeId,
      fullName: data.fullName,
      maxWeeklyHours: data.maxWeeklyHours,
      mustChangePassword: true,
      passwordHash,
      role: USER_ROLES.EMPLOYEE,
      skills: data.skills,
      status: ACCOUNT_STATUSES.ACTIVE,
    })

    return response.status(201).json({ user: employee.toSafeObject() })
  } catch (error) {
    return next(error)
  }
}

async function listEmployees(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['query'] })
    const page = data.page || 1
    const limit = data.limit || 20
    const filter = { role: USER_ROLES.EMPLOYEE }

    if (data.status) {
      filter.status = data.status
    }

    if (data.department) {
      filter.department = { $regex: `^${escapeRegex(data.department)}$`, $options: 'i' }
    }

    if (data.skill) {
      filter.skills = { $regex: `^${escapeRegex(data.skill)}$`, $options: 'i' }
    }

    if (data.q) {
      const expression = { $regex: escapeRegex(data.q), $options: 'i' }
      filter.$or = [{ fullName: expression }, { employeeId: expression }]
    }

    const [total, employees] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .sort({ fullName: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ])

    return response.status(200).json({
      pagination: {
        limit,
        page,
        total,
        totalPages: Math.ceil(total / limit),
      },
      users: employees.map((employee) => employee.toSafeObject()),
    })
  } catch (error) {
    return next(error)
  }
}

async function getEmployee(request, response, next) {
  try {
    const employee = await User.findOne(getEmployeeQuery(request.params.id))

    if (!employee) {
      throw new AppError('Employee was not found.', 404, undefined, 'EMPLOYEE_NOT_FOUND')
    }

    return response.status(200).json({ user: employee.toSafeObject() })
  } catch (error) {
    return next(error)
  }
}

async function updateEmployee(request, response, next) {
  try {
    const employee = await User.findOne(getEmployeeQuery(request.params.id))

    if (!employee) {
      throw new AppError('Employee was not found.', 404, undefined, 'EMPLOYEE_NOT_FOUND')
    }

    const data = matchedData(request, { locations: ['body'] })
    const fields = ['fullName', 'department', 'designation', 'skills', 'maxWeeklyHours']

    for (const field of fields) {
      if (Object.hasOwn(data, field)) {
        employee[field] = data[field]
      }
    }

    await employee.save()

    return response.status(200).json({ user: employee.toSafeObject() })
  } catch (error) {
    return next(error)
  }
}

async function updateEmployeeStatus(request, response, next) {
  try {
    const employee = await User.findOne(getEmployeeQuery(request.params.id)).select('+tokenVersion')

    if (!employee) {
      throw new AppError('Employee was not found.', 404, undefined, 'EMPLOYEE_NOT_FOUND')
    }

    if (request.body.status === ACCOUNT_STATUSES.INACTIVE && employee.status !== ACCOUNT_STATUSES.INACTIVE) {
      employee.tokenVersion += 1
    }

    employee.status = request.body.status
    await employee.save()

    return response.status(200).json({ user: employee.toSafeObject() })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  createEmployee,
  getEmployee,
  listEmployees,
  updateEmployee,
  updateEmployeeStatus,
}
