const { Availability } = require('../models/Availability')
const { ACCOUNT_STATUSES } = require('../models/User')
const { Shift } = require('../models/Shift')
const { SHIFT_PRESETS, SHIFT_STATUSES, SHIFT_TYPES } = require('../constants/scheduling')
const AppError = require('../utils/AppError')
const {
  addLocalDays,
  getKolkataWeekBounds,
  hoursOverlappingRange,
  localDateTimeToUtc,
  parseLocalDate,
  rangesOverlap,
} = require('../utils/schedulingTime')

function normalizedValues(values) {
  return new Set((values || []).map((value) => String(value).trim().toLocaleLowerCase()).filter(Boolean))
}

function getMinimumRestHours() {
  const configured = Number(process.env.MINIMUM_REST_HOURS)
  return Number.isFinite(configured) && configured >= 0 && configured <= 48 ? configured : 8
}

function isSkillCompatible(employeeSkills, requiredSkills) {
  const employeeSet = normalizedValues(employeeSkills)
  return (requiredSkills || []).every((skill) => employeeSet.has(String(skill).trim().toLocaleLowerCase()))
}

function resolveShiftTiming({ date, endAt, shiftType, startAt }) {
  if (!Object.values(SHIFT_TYPES).includes(shiftType)) {
    throw new AppError('A valid shift type is required.', 422, undefined, 'INVALID_SHIFT_TYPE')
  }

  if (shiftType !== SHIFT_TYPES.CUSTOM && date) {
    parseLocalDate(date)
    const preset = SHIFT_PRESETS[shiftType]
    const resolvedStart = localDateTimeToUtc(date, preset.startTime)
    const resolvedEnd = localDateTimeToUtc(
      preset.crossesMidnight ? addLocalDays(date, 1) : date,
      preset.endTime,
    )
    return { startAt: resolvedStart, endAt: resolvedEnd }
  }

  const resolvedStart = new Date(startAt)
  const resolvedEnd = new Date(endAt)

  if (Number.isNaN(resolvedStart.getTime()) || Number.isNaN(resolvedEnd.getTime()) || resolvedEnd <= resolvedStart) {
    throw new AppError('Shift start and end must form a valid time range.', 422, undefined, 'INVALID_SHIFT_TIME')
  }

  return { startAt: resolvedStart, endAt: resolvedEnd }
}

function getOverlapQuery(startAt, endAt, excludeShiftId) {
  const query = {
    status: { $ne: SHIFT_STATUSES.CANCELLED },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  }

  if (excludeShiftId) {
    query._id = { $ne: excludeShiftId }
  }

  return query
}

async function getWeeklyWorkload(employeeId, dateValue, { excludeShiftId, session } = {}) {
  const { start, end } = getKolkataWeekBounds(dateValue)
  const shifts = await Shift.find({
    employee: employeeId,
    ...getOverlapQuery(start, end, excludeShiftId),
  })
    .select('startAt endAt')
    .session(session || null)

  const hours = shifts.reduce(
    (total, shift) => total + hoursOverlappingRange(shift.startAt, shift.endAt, start, end),
    0,
  )

  return { hours, shifts, weekStart: start, weekEnd: end }
}

async function getWorkloadForRange(employeeId, startAt, endAt, options = {}) {
  const workloads = []
  let cursor = new Date(startAt)

  while (cursor < endAt) {
    const { hours, weekEnd, weekStart } = await getWeeklyWorkload(employeeId, cursor, options)
    const additionalHours = hoursOverlappingRange(startAt, endAt, weekStart, weekEnd)
    workloads.push({
      currentHours: hours,
      projectedHours: hours + additionalHours,
      shiftHours: additionalHours,
      weekEnd,
      weekStart,
    })
    cursor = weekEnd
  }

  return workloads
}

async function checkAvailability(employeeId, startAt, endAt, { excludeAvailabilityId, session } = {}) {
  const query = {
    employee: employeeId,
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  }

  if (excludeAvailabilityId) query._id = { $ne: excludeAvailabilityId }

  const conflicts = await Availability.find(query).select('startAt endAt isAllDay').session(session || null)
  return { available: conflicts.length === 0, conflicts }
}

async function checkShiftOverlap(employeeId, startAt, endAt, { excludeShiftId, session } = {}) {
  const conflicts = await Shift.find({
    employee: employeeId,
    ...getOverlapQuery(startAt, endAt, excludeShiftId),
  })
    .select('_id startAt endAt shiftType')
    .session(session || null)

  return { conflicts, hasConflict: conflicts.length > 0 }
}

async function checkMinimumRest(employeeId, startAt, endAt, { excludeShiftId, session } = {}) {
  const restMs = getMinimumRestHours() * 60 * 60 * 1000
  if (!restMs) return { hasConflict: false, conflicts: [], minimumRestHours: 0 }

  const nearby = await Shift.find({
    employee: employeeId,
    status: { $ne: SHIFT_STATUSES.CANCELLED },
    startAt: { $lt: new Date(endAt.getTime() + restMs) },
    endAt: { $gt: new Date(startAt.getTime() - restMs) },
    ...(excludeShiftId ? { _id: { $ne: excludeShiftId } } : {}),
  })
    .select('_id startAt endAt')
    .session(session || null)

  const conflicts = nearby.filter((shift) => {
    if (rangesOverlap(startAt, endAt, shift.startAt, shift.endAt)) return false
    const gap = shift.endAt <= startAt
      ? startAt.getTime() - shift.endAt.getTime()
      : shift.startAt.getTime() - endAt.getTime()
    return gap >= 0 && gap < restMs
  })

  return { hasConflict: conflicts.length > 0, conflicts, minimumRestHours: getMinimumRestHours() }
}

async function assessAssignment(employee, shiftInput, options = {}) {
  const startAt = new Date(shiftInput.startAt)
  const endAt = new Date(shiftInput.endAt)
  const requiredSkills = shiftInput.requiredSkills || []
  const reasons = []

  if (!employee || employee.status !== ACCOUNT_STATUSES.ACTIVE) reasons.push('Employee account is inactive.')
  if (!employee || String(employee.department).trim().toLocaleLowerCase() !== String(shiftInput.department).trim().toLocaleLowerCase()) {
    reasons.push('Employee belongs to a different department.')
  }
  if (!isSkillCompatible(employee?.skills, requiredSkills)) reasons.push('Employee is missing one or more required skills.')

  const [overlap, availability, rest, workloads] = await Promise.all([
    checkShiftOverlap(employee._id, startAt, endAt, options),
    checkAvailability(employee._id, startAt, endAt, options),
    checkMinimumRest(employee._id, startAt, endAt, options),
    getWorkloadForRange(employee._id, startAt, endAt, options),
  ])

  if (overlap.hasConflict) reasons.push('Employee already has an overlapping shift.')
  if (!availability.available) reasons.push('Employee is unavailable during this shift.')
  if (rest.hasConflict) reasons.push(`Employee needs ${rest.minimumRestHours} hours of rest between shifts.`)
  if (workloads.some((workload) => workload.projectedHours > employee.maxWeeklyHours)) {
    reasons.push('Shift would exceed the employee weekly working-hour limit.')
  }

  return {
    available: availability.available,
    eligible: reasons.length === 0,
    minimumRestHours: rest.minimumRestHours,
    overlapConflicts: overlap.conflicts,
    reasons,
    restConflicts: rest.conflicts,
    weeklyWorkloads: workloads,
  }
}

function assertEligible(assessment) {
  if (!assessment.eligible) {
    throw new AppError(assessment.reasons[0], 422, assessment.reasons.map((message) => ({ message })), 'SCHEDULING_CONFLICT')
  }
}

module.exports = {
  assessAssignment,
  assertEligible,
  checkAvailability,
  checkMinimumRest,
  checkShiftOverlap,
  getMinimumRestHours,
  getWeeklyWorkload,
  getWorkloadForRange,
  isSkillCompatible,
  resolveShiftTiming,
}
