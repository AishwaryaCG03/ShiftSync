const { matchedData } = require('express-validator')
const { SHIFT_STATUSES } = require('../constants/scheduling')
const { USER_ROLES, User } = require('../models/User')
const { Shift } = require('../models/Shift')
const { assessAssignment, assertEligible, resolveShiftTiming } = require('../services/schedulingService')
const { findReplacementCandidates } = require('../services/replacementMatchingService')
const { createNotification } = require('../services/notificationService')
const { recordActivity } = require('../services/activityService')
const AppError = require('../utils/AppError')

function shiftResponse(shift) {
  return shift.toObject ? shift.toObject() : shift
}

function assertFuture(shift) {
  if (new Date(shift.startAt) <= new Date()) {
    throw new AppError('Only future shifts can be changed or cancelled.', 422, undefined, 'SHIFT_NOT_FUTURE')
  }
}

async function findEmployee(employeeId) {
  const employee = await User.findOne({ _id: employeeId, role: USER_ROLES.EMPLOYEE })
  if (!employee) throw new AppError('Employee was not found.', 404, undefined, 'EMPLOYEE_NOT_FOUND')
  return employee
}

async function createShift(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['body'] })
    const employee = await findEmployee(data.employeeId)
    const timing = resolveShiftTiming(data)

    if (timing.startAt <= new Date()) {
      throw new AppError('Past shifts cannot be created.', 422, undefined, 'SHIFT_IN_PAST')
    }

    const payload = { ...data, ...timing, employee: employee._id }
    delete payload.employeeId
    delete payload.date
    const assessment = await assessAssignment(employee, payload)
    assertEligible(assessment)

    const shift = await Shift.create({ ...payload, createdBy: request.user._id })
    await Promise.all([
      createNotification({
        recipient: employee._id,
        type: 'shift-assigned',
        title: 'New shift assignment',
        message: `You have been assigned a ${shift.shiftType} shift.`,
        shift: shift._id,
      }),
      recordActivity({ actor: request.user._id, action: 'Shift created', shift: shift._id, employee: employee._id }),
    ])
    return response.status(201).json({ shift: shiftResponse(shift), eligibility: assessment })
  } catch (error) {
    return next(error)
  }
}

async function listShifts(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['query'] })
    const filter = {}
    if (request.user.role !== USER_ROLES.MANAGER) filter.employee = request.user._id
    else if (data.employeeId) filter.employee = data.employeeId
    if (data.department) filter.department = data.department
    if (data.shiftType) filter.shiftType = data.shiftType
    if (data.status) filter.status = data.status
    if (data.start || data.end) {
      if (data.end) filter.startAt = { $lt: new Date(data.end) }
      if (data.start) filter.endAt = { $gt: new Date(data.start) }
    }

    const shifts = await Shift.find(filter)
      .populate('employee', 'fullName employeeId department designation')
      .populate('createdBy', 'fullName employeeId')
      .sort({ startAt: 1, _id: 1 })
    return response.status(200).json({ shifts: shifts.map(shiftResponse) })
  } catch (error) {
    return next(error)
  }
}

async function getShift(request, response, next) {
  try {
    const shift = await Shift.findById(request.params.id)
      .populate('employee', 'fullName employeeId department designation skills maxWeeklyHours')
      .populate('createdBy', 'fullName employeeId')
    if (!shift) throw new AppError('Shift was not found.', 404, undefined, 'SHIFT_NOT_FOUND')
    if (request.user.role !== USER_ROLES.MANAGER && String(shift.employee._id) !== String(request.user._id)) {
      throw new AppError('You are not authorized to view this shift.', 403, undefined, 'FORBIDDEN')
    }
    return response.status(200).json({ shift: shiftResponse(shift) })
  } catch (error) {
    return next(error)
  }
}

async function updateShift(request, response, next) {
  try {
    const shift = await Shift.findById(request.params.id)
    if (!shift) throw new AppError('Shift was not found.', 404, undefined, 'SHIFT_NOT_FOUND')
    if (shift.status === SHIFT_STATUSES.CANCELLED) throw new AppError('Cancelled shifts cannot be edited.', 422, undefined, 'SHIFT_CANCELLED')
    assertFuture(shift)

    const data = matchedData(request, { locations: ['body'] })
    const previousEmployee = shift.employee
    const employee = await findEmployee(data.employeeId || shift.employee)
    const proposed = {
      department: data.department || shift.department,
      endAt: data.endAt || shift.endAt,
      requiredSkills: Object.hasOwn(data, 'requiredSkills') ? data.requiredSkills : shift.requiredSkills,
      shiftType: data.shiftType || shift.shiftType,
      startAt: data.startAt || shift.startAt,
      ...(data.date ? { date: data.date } : {}),
    }
    const timing = resolveShiftTiming(proposed)
    if (timing.startAt <= new Date()) throw new AppError('Past shifts cannot be created.', 422, undefined, 'SHIFT_IN_PAST')

    const payload = { ...proposed, ...timing }
    const assessment = await assessAssignment(employee, payload, { excludeShiftId: shift._id })
    assertEligible(assessment)

    const fields = ['department', 'requiredSkills', 'workLocation', 'notes', 'shiftType']
    for (const field of fields) if (Object.hasOwn(data, field)) shift[field] = data[field]
    shift.employee = employee._id
    shift.startAt = timing.startAt
    shift.endAt = timing.endAt
    await shift.save()
    await Promise.all([
      createNotification({
        recipient: shift.employee,
        type: 'shift-modified',
        title: 'Shift updated',
        message: 'A Manager updated one of your future shifts.',
        shift: shift._id,
      }),
      ...(String(previousEmployee) !== String(shift.employee)
        ? [createNotification({ recipient: previousEmployee, type: 'shift-reassigned', title: 'Shift reassigned', message: 'A Manager reassigned one of your future shifts.', shift: shift._id })]
        : []),
      recordActivity({ actor: request.user._id, action: 'Shift edited', shift: shift._id, employee: shift.employee }),
    ])
    return response.status(200).json({ shift: shiftResponse(shift), eligibility: assessment })
  } catch (error) {
    return next(error)
  }
}

async function cancelShift(request, response, next) {
  try {
    const shift = await Shift.findById(request.params.id)
    if (!shift) throw new AppError('Shift was not found.', 404, undefined, 'SHIFT_NOT_FOUND')
    assertFuture(shift)
    if (shift.status === SHIFT_STATUSES.CANCELLED) {
      throw new AppError('This shift is already cancelled.', 422, undefined, 'SHIFT_CANCELLED')
    }
    shift.status = SHIFT_STATUSES.CANCELLED
    await shift.save()
    await Promise.all([
      createNotification({ recipient: shift.employee, type: 'shift-cancelled', title: 'Shift cancelled', message: 'A Manager cancelled one of your future shifts.', shift: shift._id }),
      recordActivity({ actor: request.user._id, action: 'Shift cancelled', shift: shift._id, employee: shift.employee }),
    ])
    return response.status(200).json({ shift: shiftResponse(shift) })
  } catch (error) {
    return next(error)
  }
}

async function listShiftCandidates(request, response, next) {
  try {
    const shift = await Shift.findById(request.params.id)
    if (!shift) throw new AppError('Shift was not found.', 404, undefined, 'SHIFT_NOT_FOUND')
    if (shift.status !== SHIFT_STATUSES.SCHEDULED || shift.startAt <= new Date()) {
      throw new AppError('Only upcoming scheduled shifts have replacement candidates.', 422, undefined, 'SHIFT_NOT_ELIGIBLE')
    }
    const result = await findReplacementCandidates(shift, { includeIneligible: true })
    return response.status(200).json({ candidates: result.candidates, ineligible: result.ineligible })
  } catch (error) {
    return next(error)
  }
}

module.exports = { cancelShift, createShift, getShift, listShiftCandidates, listShifts, updateShift }
