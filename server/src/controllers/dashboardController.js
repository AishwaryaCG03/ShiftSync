const { REPLACEMENT_STATUSES, SHIFT_STATUSES } = require('../constants/scheduling')
const { Activity } = require('../models/Activity')
const { Notification } = require('../models/Notification')
const { ReplacementRequest } = require('../models/ReplacementRequest')
const { Shift } = require('../models/Shift')
const { ACCOUNT_STATUSES, USER_ROLES, User } = require('../models/User')
const { getKolkataWeekBounds, formatKolkataDate, localDateTimeToUtc } = require('../utils/schedulingTime')
const AppError = require('../utils/AppError')
const { getWeeklyWorkload } = require('../services/schedulingService')

function todayBounds(now = new Date()) {
  const start = localDateTimeToUtc(formatKolkataDate(now))
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) }
}

function selectedWeek(request) {
  const value = request.query.week
  if (value && Number.isNaN(new Date(value).getTime())) {
    throw new AppError('Week must be a valid ISO date-time.', 422, undefined, 'INVALID_WEEK')
  }
  return getKolkataWeekBounds(value || new Date())
}

function overlapRange(start, end) {
  return { endAt: { $gt: start }, startAt: { $lt: end } }
}

function workloadStatus(percentage) {
  if (percentage > 100) return 'Over capacity'
  if (percentage >= 100) return 'Full capacity'
  if (percentage >= 80) return 'High workload'
  if (percentage >= 60) return 'Moderate workload'
  return 'Low workload'
}

async function managerDashboard(request, response, next) {
  try {
    const now = new Date()
    const today = todayBounds(now)
    const week = selectedWeek(request)
    const employeeFilter = { role: USER_ROLES.EMPLOYEE, status: ACCOUNT_STATUSES.ACTIVE }
    const [activeEmployees, scheduledToday, weeklyShifts, pendingApprovals, employees, todaySchedule, recentRequests, recentActivity, distribution] = await Promise.all([
      User.countDocuments(employeeFilter),
      Shift.countDocuments({ status: SHIFT_STATUSES.SCHEDULED, ...overlapRange(today.start, today.end) }),
      Shift.countDocuments({ status: { $ne: SHIFT_STATUSES.CANCELLED }, ...overlapRange(week.start, week.end) }),
      ReplacementRequest.countDocuments({ status: REPLACEMENT_STATUSES.AWAITING_APPROVAL }),
      User.find(employeeFilter).select('fullName employeeId department maxWeeklyHours'),
      Shift.find({ status: SHIFT_STATUSES.SCHEDULED, ...overlapRange(today.start, today.end) }).populate('employee', 'fullName employeeId department designation').sort({ startAt: 1 }),
      ReplacementRequest.find({}).populate('originalEmployee replacementEmployee', 'fullName employeeId').sort({ createdAt: -1 }).limit(5),
      Activity.find({}).populate('actor', 'fullName employeeId').sort({ createdAt: -1 }).limit(8),
      Shift.aggregate([
        { $match: { status: { $ne: SHIFT_STATUSES.CANCELLED }, ...overlapRange(week.start, week.end) } },
        { $group: { _id: '$shiftType', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ])
    const workloads = await Promise.all(employees.map(async (employee) => {
      const weekly = await getWeeklyWorkload(employee._id, week.start)
      const percentage = employee.maxWeeklyHours ? (weekly.hours / employee.maxWeeklyHours) * 100 : 0
      return {
        department: employee.department,
        employeeId: employee.employeeId,
        maximumWeeklyHours: employee.maxWeeklyHours,
        name: employee.fullName,
        remainingHours: Number((employee.maxWeeklyHours - weekly.hours).toFixed(2)),
        scheduledHours: Number(weekly.hours.toFixed(2)),
        shiftCount: weekly.shifts.length,
        workloadPercentage: Number(percentage.toFixed(1)),
        workloadStatus: workloadStatus(percentage),
      }
    }))
    const totalScheduledHours = workloads.reduce((sum, entry) => sum + entry.scheduledHours, 0)
    const totalAvailableCapacity = workloads.reduce((sum, entry) => sum + entry.maximumWeeklyHours, 0)
    const averageWorkloadPercentage = totalAvailableCapacity
      ? Number(((totalScheduledHours / totalAvailableCapacity) * 100).toFixed(1))
      : 0
    const nearLimit = workloads.filter((entry) => entry.workloadPercentage >= 80).length
    const noScheduledShifts = workloads.filter((entry) => entry.shiftCount === 0).length
    return response.status(200).json({
      summary: {
        activeEmployees,
        averageWorkloadPercentage,
        employeesApproachingLimits: nearLimit,
        employeesWithNoShifts: noScheduledShifts,
        pendingApprovals,
        scheduledToday,
        totalAvailableCapacity: Number(totalAvailableCapacity.toFixed(2)),
        totalScheduledHours: Number(totalScheduledHours.toFixed(2)),
        totalShiftsThisWeek: weeklyShifts,
      },
      week: { end: week.end, start: week.start },
      workloadChart: workloads.sort((a, b) => b.workloadPercentage - a.workloadPercentage || a.employeeId.localeCompare(b.employeeId)),
      shiftDistribution: distribution.map((entry) => ({ shiftType: entry._id, count: entry.count })),
      todaySchedule,
      recentRequests,
      recentActivity,
    })
  } catch (error) {
    return next(error)
  }
}

async function employeeDashboard(request, response, next) {
  try {
    const now = new Date()
    const week = selectedWeek(request)
    const [nextShift, weekly, ownPending, incoming, weeklySchedule, notifications] = await Promise.all([
      Shift.findOne({ employee: request.user._id, status: SHIFT_STATUSES.SCHEDULED, startAt: { $gt: now } }).sort({ startAt: 1 }),
      getWeeklyWorkload(request.user._id, week.start),
      ReplacementRequest.countDocuments({ originalEmployee: request.user._id, status: { $in: [REPLACEMENT_STATUSES.PENDING, REPLACEMENT_STATUSES.AWAITING_APPROVAL] } }),
      ReplacementRequest.countDocuments({ status: REPLACEMENT_STATUSES.PENDING, candidateResponses: { $elemMatch: { employee: request.user._id, response: 'Offered' } } }),
      Shift.find({ employee: request.user._id, status: { $ne: SHIFT_STATUSES.CANCELLED }, ...overlapRange(week.start, week.end) }).sort({ startAt: 1 }),
      Notification.find({ recipient: request.user._id }).sort({ createdAt: -1 }).limit(5),
    ])
    return response.status(200).json({
      nextShift,
      scheduledHoursThisWeek: Number(weekly.hours.toFixed(2)),
      remainingWeeklyCapacity: Math.max(0, request.user.maxWeeklyHours - weekly.hours),
      pendingReplacementRequests: ownPending,
      incomingReplacementRequests: incoming,
      weeklySchedule,
      week: { end: week.end, start: week.start },
      recentNotifications: notifications,
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { employeeDashboard, managerDashboard }
