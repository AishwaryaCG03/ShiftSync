const { REPLACEMENT_STATUSES } = require('../constants/scheduling')
const { ReplacementRequest } = require('../models/ReplacementRequest')
const { Shift } = require('../models/Shift')
const { ACCOUNT_STATUSES, USER_ROLES, User } = require('../models/User')
const { assessAssignment } = require('./schedulingService')

function matchedSkills(employeeSkills, requiredSkills) {
  const employeeSkillMap = new Map((employeeSkills || []).map((skill) => [String(skill).trim().toLocaleLowerCase(), skill]))
  return (requiredSkills || [])
    .map((skill) => employeeSkillMap.get(String(skill).trim().toLocaleLowerCase()))
    .filter(Boolean)
}

async function recentReplacementCounts(employeeIds, now = new Date()) {
  if (!employeeIds.length) return new Map()
  const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const counts = await ReplacementRequest.aggregate([
    {
      $match: {
        replacementEmployee: { $in: employeeIds },
        status: REPLACEMENT_STATUSES.APPROVED,
        updatedAt: { $gte: since },
      },
    },
    { $group: { _id: '$replacementEmployee', count: { $sum: 1 } } },
  ])
  return new Map(counts.map((entry) => [String(entry._id), entry.count]))
}

function candidateReasons(employee, assessment, replacementCount) {
  const workload = assessment.weeklyWorkloads[0]
  const reasons = [
    'All required skills matched.',
    'Available during the shift.',
    'No scheduling conflicts.',
    `Current workload: ${workload.currentHours.toFixed(1)}/${employee.maxWeeklyHours} hours.`,
    `Projected workload: ${workload.projectedHours.toFixed(1)}/${employee.maxWeeklyHours} hours.`,
  ]
  if (replacementCount === 0) reasons.push('No approved replacement assignments in the previous 30 days.')
  return reasons
}

async function findReplacementCandidates(shiftOrId, { excludeEmployeeId, includeIneligible = false, now = new Date() } = {}) {
  const shift = typeof shiftOrId === 'object'
    ? shiftOrId
    : await Shift.findById(shiftOrId)
  if (!shift) return { candidates: [], ineligible: [], shift: null }

  const originalEmployeeId = String(excludeEmployeeId || shift.employee)
  const employees = await User.find({
    _id: { $ne: originalEmployeeId },
    role: USER_ROLES.EMPLOYEE,
    status: ACCOUNT_STATUSES.ACTIVE,
    department: { $regex: `^${String(shift.department).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  }).sort({ employeeId: 1, _id: 1 })
  const replacementCounts = await recentReplacementCounts(employees.map((employee) => employee._id), now)

  const assessed = await Promise.all(employees.map(async (employee) => {
    const assessment = await assessAssignment(employee, shift)
    return { assessment, employee }
  }))

  const candidates = assessed
    .filter(({ assessment }) => assessment.eligible)
    .map(({ assessment, employee }) => {
      const workload = assessment.weeklyWorkloads[0]
      const replacementCount = replacementCounts.get(String(employee._id)) || 0
      return {
        employee: {
          _id: employee._id,
          employeeId: employee.employeeId,
          fullName: employee.fullName,
        },
        matchingSkills: matchedSkills(employee.skills, shift.requiredSkills),
        currentWeeklyHours: workload.currentHours,
        projectedWeeklyHours: workload.projectedHours,
        remainingCapacity: Math.max(0, employee.maxWeeklyHours - workload.projectedHours),
        workloadPercentage: (workload.projectedHours / employee.maxWeeklyHours) * 100,
        recentReplacementAssignments: replacementCount,
        reasons: candidateReasons(employee, assessment, replacementCount),
      }
    })
    .sort((first, second) => (
      first.workloadPercentage - second.workloadPercentage
      || first.recentReplacementAssignments - second.recentReplacementAssignments
      || first.employee.employeeId.localeCompare(second.employee.employeeId)
    ))
    .map((candidate, index, all) => ({
      ...candidate,
      rank: index + 1,
      reasons: [
        ...candidate.reasons,
        ...(index === 0 && all.length > 1 ? ['Lower projected workload than other eligible candidates.'] : []),
      ],
    }))

  const ineligible = includeIneligible
    ? assessed.filter(({ assessment }) => !assessment.eligible).map(({ assessment, employee }) => ({
      employee: { _id: employee._id, employeeId: employee.employeeId, fullName: employee.fullName },
      reasons: assessment.reasons,
    }))
    : []

  return { candidates, ineligible, shift }
}

module.exports = { findReplacementCandidates, recentReplacementCounts }
