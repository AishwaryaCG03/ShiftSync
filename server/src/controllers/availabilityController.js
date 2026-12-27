const { matchedData } = require('express-validator')
const { Availability } = require('../models/Availability')
const { Shift } = require('../models/Shift')
const { SHIFT_STATUSES } = require('../constants/scheduling')
const { ACCOUNT_STATUSES, USER_ROLES, User } = require('../models/User')
const { createNotifications } = require('../services/notificationService')
const { checkAvailability } = require('../services/schedulingService')
const { addLocalDays, formatKolkataDate, localDateTimeToUtc } = require('../utils/schedulingTime')
const AppError = require('../utils/AppError')

function resolveAvailabilityTiming(data, existing = {}) {
  const isAllDay = Object.hasOwn(data, 'isAllDay') ? data.isAllDay : existing.isAllDay
  if (isAllDay) {
    const date = data.date || (existing.startAt ? formatKolkataDate(existing.startAt) : null)
    if (!date) throw new AppError('An all-day record requires a date.', 422, undefined, 'INVALID_AVAILABILITY_TIME')
    return { endAt: localDateTimeToUtc(addLocalDays(date, 1)), isAllDay: true, startAt: localDateTimeToUtc(date) }
  }

  const startAt = new Date(data.startAt || existing.startAt)
  const endAt = new Date(data.endAt || existing.endAt)
  if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt <= startAt) {
    throw new AppError('Unavailable end must be after start.', 422, undefined, 'INVALID_AVAILABILITY_TIME')
  }
  return { startAt, endAt, isAllDay: false }
}

async function findShiftConflicts(employee, startAt, endAt) {
  return Shift.find({
    employee,
    status: { $ne: SHIFT_STATUSES.CANCELLED },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  })
    .select('_id startAt endAt shiftType workLocation')
    .sort({ startAt: 1 })
}

function toAvailabilityResponse(record) {
  return record.toObject ? record.toObject() : record
}

async function notifyManagersOfAvailabilityConflict(employee, shiftConflicts, record) {
  if (!shiftConflicts.length) return
  const managers = await User.find({ role: USER_ROLES.MANAGER, status: ACCOUNT_STATUSES.ACTIVE }).select('_id')
  await createNotifications(managers.map((manager) => manager._id), {
    type: 'availability-conflict',
    title: 'Availability conflicts with an assigned shift',
    message: `${employee.fullName} marked time unavailable while retaining ${shiftConflicts.length} assigned shift${shiftConflicts.length === 1 ? '' : 's'}.`,
    shift: shiftConflicts[0]._id,
  })
}

async function listAvailability(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['query'] })
    const filter = { employee: request.user._id }
    if (data.start || data.end) {
      filter.startAt = {}
      if (data.start) filter.startAt.$gte = new Date(data.start)
      if (data.end) filter.startAt.$lt = new Date(data.end)
    }
    const records = await Availability.find(filter).sort({ startAt: -1, _id: -1 })
    return response.status(200).json({ availability: records.map(toAvailabilityResponse) })
  } catch (error) {
    return next(error)
  }
}

async function createAvailability(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['body'] })
    const timing = resolveAvailabilityTiming(data)
    const availability = await checkAvailability(request.user._id, timing.startAt, timing.endAt)
    if (!availability.available) {
      throw new AppError('This unavailability period overlaps an existing record.', 409, undefined, 'AVAILABILITY_OVERLAP')
    }

    const shiftConflicts = await findShiftConflicts(request.user._id, timing.startAt, timing.endAt)
    if (shiftConflicts.length && !data.acknowledgeShiftConflicts) {
      return response.status(409).json({
        code: 'ASSIGNED_SHIFT_CONFLICT',
        message: 'This period conflicts with assigned shifts. Confirm to save without cancelling those shifts.',
        shiftConflicts,
      })
    }

    const record = await Availability.create({
      employee: request.user._id,
      note: data.note || '',
      ...timing,
    })
    await notifyManagersOfAvailabilityConflict(request.user, shiftConflicts, record)
    return response.status(201).json({ availability: toAvailabilityResponse(record), shiftConflicts })
  } catch (error) {
    return next(error)
  }
}

async function updateAvailability(request, response, next) {
  try {
    const record = await Availability.findOne({ _id: request.params.id, employee: request.user._id })
    if (!record) throw new AppError('Availability record was not found.', 404, undefined, 'AVAILABILITY_NOT_FOUND')
    const data = matchedData(request, { locations: ['body'] })
    const timing = resolveAvailabilityTiming(data, record)
    const availability = await checkAvailability(request.user._id, timing.startAt, timing.endAt, { excludeAvailabilityId: record._id })
    if (!availability.available) {
      throw new AppError('This unavailability period overlaps an existing record.', 409, undefined, 'AVAILABILITY_OVERLAP')
    }

    const shiftConflicts = await findShiftConflicts(request.user._id, timing.startAt, timing.endAt)
    if (shiftConflicts.length && !data.acknowledgeShiftConflicts) {
      return response.status(409).json({
        code: 'ASSIGNED_SHIFT_CONFLICT',
        message: 'This period conflicts with assigned shifts. Confirm to save without cancelling those shifts.',
        shiftConflicts,
      })
    }

    record.startAt = timing.startAt
    record.endAt = timing.endAt
    record.isAllDay = timing.isAllDay
    if (Object.hasOwn(data, 'note')) record.note = data.note
    await record.save()
    await notifyManagersOfAvailabilityConflict(request.user, shiftConflicts, record)
    return response.status(200).json({ availability: toAvailabilityResponse(record), shiftConflicts })
  } catch (error) {
    return next(error)
  }
}

async function deleteAvailability(request, response, next) {
  try {
    const record = await Availability.findOneAndDelete({ _id: request.params.id, employee: request.user._id })
    if (!record) throw new AppError('Availability record was not found.', 404, undefined, 'AVAILABILITY_NOT_FOUND')
    return response.status(204).send()
  } catch (error) {
    return next(error)
  }
}

module.exports = { createAvailability, deleteAvailability, listAvailability, updateAvailability }
