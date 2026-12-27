const crypto = require('crypto')
const { matchedData } = require('express-validator')
const {
  REPLACEMENT_PRIORITIES,
  REPLACEMENT_STATUSES,
  SHIFT_STATUSES,
} = require('../constants/scheduling')
const { ReplacementRequest } = require('../models/ReplacementRequest')
const { Shift } = require('../models/Shift')
const { USER_ROLES, User } = require('../models/User')
const { findReplacementCandidates } = require('../services/replacementMatchingService')
const { assessAssignment } = require('../services/schedulingService')
const { createNotification, createNotifications } = require('../services/notificationService')
const { recordActivity } = require('../services/activityService')
const AppError = require('../utils/AppError')

const POPULATE = [
  { path: 'originalEmployee', select: 'fullName employeeId department designation' },
  { path: 'replacementEmployee', select: 'fullName employeeId department designation' },
  { path: 'originalShift', select: 'employee shiftType startAt endAt department requiredSkills workLocation status' },
  { path: 'candidateResponses.employee', select: 'fullName employeeId department designation' },
  { path: 'managerDecision.manager', select: 'fullName employeeId' },
]

function expireAtForShift(shift) {
  const expiry = new Date(shift.startAt.getTime() - 60 * 60 * 1000)
  return expiry > new Date() ? expiry : new Date(shift.startAt)
}

function cleanCandidate(candidate) {
  return {
    employee: candidate.employee._id,
    rank: candidate.rank,
    matchingSkills: candidate.matchingSkills,
    currentWeeklyHours: candidate.currentWeeklyHours,
    projectedWeeklyHours: candidate.projectedWeeklyHours,
    remainingCapacity: candidate.remainingCapacity,
    reasons: candidate.reasons,
  }
}

function toManagerResponse(request) {
  return request.toObject ? request.toObject() : request
}

function toEmployeeResponse(request, requesterId) {
  const result = toManagerResponse(request)
  const isOriginal = String(result.originalEmployee?._id || result.originalEmployee) === String(requesterId)
  if (!isOriginal) {
    delete result.reason
    delete result.matchingSnapshot
    if (result.candidateResponses) {
      result.candidateResponses = result.candidateResponses
        .filter((entry) => String(entry.employee?._id || entry.employee) === String(requesterId))
    }
  }
  return result
}

async function expireOutstandingRequests() {
  const now = new Date()
  const records = await ReplacementRequest.find({
    status: { $in: [REPLACEMENT_STATUSES.PENDING, REPLACEMENT_STATUSES.AWAITING_APPROVAL] },
    expiresAt: { $lte: now },
  }).select('originalEmployee originalShift replacementEmployee candidateResponses status')
  for (const record of records) {
    const result = await ReplacementRequest.updateOne(
      { _id: record._id, status: record.status, expiresAt: { $lte: now } },
      { $set: { status: REPLACEMENT_STATUSES.EXPIRED } },
    )
    if (result.modifiedCount) {
      const recipients = [record.originalEmployee, record.replacementEmployee, ...record.candidateResponses.map((candidate) => candidate.employee)]
      await Promise.all([
        createNotifications(recipients, { type: 'replacement-expired', title: 'Replacement request expired', message: 'A replacement request expired before final approval.', replacementRequest: record._id, shift: record.originalShift }),
        createNotifications(await activeManagerIds(), { type: 'replacement-expired', title: 'Replacement request expired', message: 'A replacement request expired before final approval.', replacementRequest: record._id, shift: record.originalShift }),
      ])
    }
  }
}

async function activeManagerIds() {
  const managers = await User.find({ role: USER_ROLES.MANAGER, status: 'Active' }).select('_id')
  return managers.map((manager) => manager._id)
}

async function createReplacementRequest(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['body'] })
    const shift = await Shift.findOne({
      _id: data.shiftId,
      employee: request.user._id,
      status: SHIFT_STATUSES.SCHEDULED,
    })
    if (!shift) throw new AppError('Only your upcoming scheduled shifts can be replaced.', 404, undefined, 'SHIFT_NOT_FOUND')
    if (shift.startAt <= new Date()) throw new AppError('Completed or past shifts cannot be replaced.', 422, undefined, 'SHIFT_NOT_ELIGIBLE')

    const match = await findReplacementCandidates(shift, { excludeEmployeeId: request.user._id })
    const candidates = match.candidates
    const isEmergency = data.priority === REPLACEMENT_PRIORITIES.EMERGENCY
    const candidateResponses = candidates.map((candidate, index) => ({
      employee: candidate.employee._id,
      response: isEmergency || index === 0 ? 'Offered' : 'Queued',
    }))
    const replacementRequest = await ReplacementRequest.create({
      originalEmployee: request.user._id,
      originalShift: shift._id,
      replacementEmployee: null,
      reason: data.reason,
      priority: data.priority,
      candidateResponses,
      status: candidates.length ? REPLACEMENT_STATUSES.PENDING : REPLACEMENT_STATUSES.NO_MATCH,
      matchingSnapshot: candidates.map(cleanCandidate),
      expiresAt: expireAtForShift(shift),
    })
    const offered = candidateResponses.filter((entry) => entry.response === 'Offered').map((entry) => entry.employee)
    await Promise.all([
      createNotifications(offered, {
        type: isEmergency ? 'emergency-replacement-request' : 'replacement-request',
        title: isEmergency ? 'Emergency replacement request' : 'Replacement request available',
        message: isEmergency ? 'An emergency shift replacement needs a response.' : 'A shift replacement request is available for you.',
        replacementRequest: replacementRequest._id,
        shift: shift._id,
      }),
      ...(candidates.length ? [] : [createNotifications(await activeManagerIds(), {
        type: 'replacement-no-match', title: 'No replacement candidates', message: 'A replacement request has no eligible candidates.', replacementRequest: replacementRequest._id, shift: shift._id,
      })]),
      createNotifications(await activeManagerIds(), {
        type: isEmergency ? 'emergency-replacement-request' : 'replacement-requested',
        title: isEmergency ? 'Emergency replacement requested' : 'Replacement requested',
        message: `${request.user.fullName} requested a replacement for a ${shift.shiftType} shift.`,
        replacementRequest: replacementRequest._id,
        shift: shift._id,
      }),
      recordActivity({ actor: request.user._id, action: 'Replacement requested', shift: shift._id, replacementRequest: replacementRequest._id }),
    ])
    return response.status(201).json({
      request: toEmployeeResponse(replacementRequest, request.user._id),
      candidateSummary: { eligibleCount: candidates.length, priority: data.priority },
    })
  } catch (error) {
    return next(error)
  }
}

async function listMyRequests(request, response, next) {
  try {
    await expireOutstandingRequests()
    const records = await ReplacementRequest.find({ originalEmployee: request.user._id })
      .populate(POPULATE)
      .sort({ createdAt: -1 })
    return response.status(200).json({ requests: records.map((record) => toEmployeeResponse(record, request.user._id)) })
  } catch (error) {
    return next(error)
  }
}

async function listIncomingRequests(request, response, next) {
  try {
    await expireOutstandingRequests()
    const records = await ReplacementRequest.find({
      status: REPLACEMENT_STATUSES.PENDING,
      expiresAt: { $gt: new Date() },
      candidateResponses: { $elemMatch: { employee: request.user._id, response: 'Offered' } },
    })
      .populate('originalShift', 'shiftType startAt endAt department requiredSkills workLocation status')
      .populate('originalEmployee', 'fullName employeeId department')
      .sort({ priority: -1, createdAt: 1 })
    return response.status(200).json({ requests: records.map((record) => toEmployeeResponse(record, request.user._id)) })
  } catch (error) {
    return next(error)
  }
}

async function listManagerRequests(request, response, next) {
  try {
    await expireOutstandingRequests()
    const data = matchedData(request, { locations: ['query'] })
    const filter = data.status ? { status: data.status } : {}
    if (data.q) {
      const escaped = data.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const people = await User.find({
        role: USER_ROLES.EMPLOYEE,
        $or: [
          { fullName: { $regex: escaped, $options: 'i' } },
          { employeeId: { $regex: escaped, $options: 'i' } },
        ],
      }).select('_id')
      const personIds = people.map((person) => person._id)
      filter.$or = [
        { originalEmployee: { $in: personIds } },
        { replacementEmployee: { $in: personIds } },
        { 'candidateResponses.employee': { $in: personIds } },
      ]
    }
    const [records, statusRows] = await Promise.all([
      ReplacementRequest.find(filter).populate(POPULATE).sort({ createdAt: -1 }),
      ReplacementRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ])
    const statusCounts = Object.values(REPLACEMENT_STATUSES).reduce((counts, status) => ({
      ...counts,
      [status]: statusRows.find((row) => row._id === status)?.count || 0,
    }), {})
    return response.status(200).json({ requests: records.map(toManagerResponse), statusCounts })
  } catch (error) {
    return next(error)
  }
}

async function getReplacementRequest(request, response, next) {
  try {
    await expireOutstandingRequests()
    const record = await ReplacementRequest.findById(request.params.id).populate(POPULATE)
    if (!record) throw new AppError('Replacement request was not found.', 404, undefined, 'REPLACEMENT_NOT_FOUND')
    const isManager = request.user.role === USER_ROLES.MANAGER
    const isOriginal = String(record.originalEmployee._id) === String(request.user._id)
    const isCandidate = record.candidateResponses.some((entry) => String(entry.employee) === String(request.user._id))
    if (!isManager && !isOriginal && !isCandidate) throw new AppError('You are not authorized to view this request.', 403, undefined, 'FORBIDDEN')
    return response.status(200).json({ request: isManager ? toManagerResponse(record) : toEmployeeResponse(record, request.user._id) })
  } catch (error) {
    return next(error)
  }
}

async function respondToRequest(request, response, next) {
  try {
    const { response: requestedResponse } = matchedData(request, { locations: ['body'] })
    await expireOutstandingRequests()
    const now = new Date()

    if (requestedResponse === 'Accepted') {
      const record = await ReplacementRequest.findOneAndUpdate(
        {
          _id: request.params.id,
          status: REPLACEMENT_STATUSES.PENDING,
          expiresAt: { $gt: now },
          replacementEmployee: null,
          candidateResponses: { $elemMatch: { employee: request.user._id, response: 'Offered' } },
        },
        {
          $set: {
            replacementEmployee: request.user._id,
            status: REPLACEMENT_STATUSES.AWAITING_APPROVAL,
            'candidateResponses.$.response': 'Accepted',
            'candidateResponses.$.respondedAt': now,
          },
        },
        { new: true },
      )
      if (!record) throw new AppError('This request is no longer available for acceptance.', 409, undefined, 'REPLACEMENT_UNAVAILABLE')
      const managerIds = await activeManagerIds()
      await Promise.all([
        createNotification({ recipient: record.originalEmployee, type: 'replacement-accepted', title: 'Replacement accepted', message: 'An employee accepted your replacement request; it is awaiting Manager approval.', replacementRequest: record._id, shift: record.originalShift }),
        createNotifications(managerIds, { type: 'replacement-awaiting-approval', title: 'Replacement awaiting approval', message: `${request.user.fullName} accepted a replacement request; Manager approval is required.`, replacementRequest: record._id, shift: record.originalShift }),
        recordActivity({ actor: request.user._id, action: 'Replacement accepted', shift: record.originalShift, replacementRequest: record._id }),
      ])
      return response.status(200).json({ request: toEmployeeResponse(record, request.user._id) })
    }

    const record = await ReplacementRequest.findOneAndUpdate(
      {
        _id: request.params.id,
        status: REPLACEMENT_STATUSES.PENDING,
        expiresAt: { $gt: now },
        candidateResponses: { $elemMatch: { employee: request.user._id, response: 'Offered' } },
      },
      { $set: { 'candidateResponses.$.response': 'Rejected', 'candidateResponses.$.respondedAt': now } },
      { new: true },
    )
    if (!record) throw new AppError('This request is no longer available for response.', 409, undefined, 'REPLACEMENT_UNAVAILABLE')

    let nextCandidate = null
    if (record.priority === REPLACEMENT_PRIORITIES.NORMAL) {
      nextCandidate = record.candidateResponses.find((entry) => entry.response === 'Queued')
      if (nextCandidate) {
        await ReplacementRequest.updateOne(
          { _id: record._id, status: REPLACEMENT_STATUSES.PENDING, 'candidateResponses.employee': nextCandidate.employee, 'candidateResponses.response': 'Queued' },
          { $set: { 'candidateResponses.$.response': 'Offered' } },
        )
      } else {
        await ReplacementRequest.updateOne(
          { _id: record._id, status: REPLACEMENT_STATUSES.PENDING },
          { $set: { status: REPLACEMENT_STATUSES.NO_MATCH } },
        )
      }
    }
    const updated = await ReplacementRequest.findById(record._id)
    await Promise.all([
      ...(nextCandidate ? [createNotification({ recipient: nextCandidate.employee, type: 'replacement-request', title: 'Replacement request available', message: 'A replacement request is now available for you.', replacementRequest: record._id, shift: record.originalShift })] : []),
      createNotification({ recipient: record.originalEmployee, type: 'replacement-declined', title: 'Replacement offer declined', message: 'A candidate declined your replacement request. The system will continue with eligible candidates where available.', replacementRequest: record._id, shift: record.originalShift }),
      createNotifications(await activeManagerIds(), { type: 'replacement-declined', title: 'Replacement offer declined', message: 'An employee declined a replacement offer.', replacementRequest: record._id, shift: record.originalShift }),
      ...(updated.status === REPLACEMENT_STATUSES.NO_MATCH ? [createNotifications(await activeManagerIds(), { type: 'replacement-no-match', title: 'No replacement candidates', message: 'A replacement request has no eligible candidates remaining.', replacementRequest: record._id, shift: record.originalShift })] : []),
      recordActivity({ actor: request.user._id, action: 'Replacement rejected', shift: record.originalShift, replacementRequest: record._id }),
    ])
    return response.status(200).json({ request: toEmployeeResponse(updated, request.user._id) })
  } catch (error) {
    return next(error)
  }
}

async function cancelReplacementRequest(request, response, next) {
  try {
    const record = await ReplacementRequest.findOneAndUpdate(
      {
        _id: request.params.id,
        originalEmployee: request.user._id,
        status: { $in: [REPLACEMENT_STATUSES.PENDING, REPLACEMENT_STATUSES.AWAITING_APPROVAL] },
        approvalLock: null,
      },
      { $set: { status: REPLACEMENT_STATUSES.CANCELLED } },
      { new: true },
    )
    if (!record) throw new AppError('This request cannot be cancelled.', 409, undefined, 'REPLACEMENT_NOT_CANCELLABLE')
    await Promise.all([
      createNotifications(await activeManagerIds(), { type: 'replacement-cancelled', title: 'Replacement request cancelled', message: `${request.user.fullName} cancelled a replacement request.`, replacementRequest: record._id, shift: record.originalShift }),
      createNotifications(record.candidateResponses.map((candidate) => candidate.employee), { type: 'replacement-cancelled', title: 'Replacement request cancelled', message: 'A replacement request offered to you has been cancelled.', replacementRequest: record._id, shift: record.originalShift }),
      recordActivity({ actor: request.user._id, action: 'Replacement cancelled', shift: record.originalShift, replacementRequest: record._id }),
    ])
    return response.status(200).json({ request: toEmployeeResponse(record, request.user._id) })
  } catch (error) {
    return next(error)
  }
}

async function decideReplacementRequest(request, response, next) {
  try {
    const data = matchedData(request, { locations: ['body'] })
    const now = new Date()
    const lock = crypto.randomUUID()
    const record = await ReplacementRequest.findOneAndUpdate(
      { _id: request.params.id, status: REPLACEMENT_STATUSES.AWAITING_APPROVAL, expiresAt: { $gt: now }, approvalLock: null },
      { $set: { approvalLock: lock } },
      { new: true },
    ).populate(POPULATE)
    if (!record) throw new AppError('This request is no longer awaiting approval.', 409, undefined, 'REPLACEMENT_NOT_APPROVABLE')

    if (data.decision === 'Rejected') {
      const updated = await ReplacementRequest.findOneAndUpdate(
        { _id: record._id, approvalLock: lock },
        { $set: { status: REPLACEMENT_STATUSES.REJECTED, approvalLock: null, managerDecision: { manager: request.user._id, notes: data.notes || '', decidedAt: now } } },
        { new: true },
      )
      await Promise.all([
        createNotifications([record.originalEmployee._id, record.replacementEmployee._id], { type: 'replacement-rejected', title: 'Replacement request rejected', message: 'A Manager rejected the replacement request.', replacementRequest: record._id, shift: record.originalShift._id }),
        recordActivity({ actor: request.user._id, action: 'Replacement rejected by Manager', shift: record.originalShift._id, replacementRequest: record._id }),
      ])
      return response.status(200).json({ request: toManagerResponse(updated) })
    }

    const shift = await Shift.findById(record.originalShift)
    if (!shift || shift.status !== SHIFT_STATUSES.SCHEDULED || shift.startAt <= now || String(shift.employee) !== String(record.originalEmployee._id)) {
      await ReplacementRequest.updateOne({ _id: record._id, approvalLock: lock }, { $set: { approvalLock: null } })
      throw new AppError('The original shift is no longer eligible for replacement.', 409, undefined, 'SHIFT_NOT_ELIGIBLE')
    }
    const replacementEmployee = await User.findById(record.replacementEmployee._id || record.replacementEmployee)
    if (!replacementEmployee) {
      await ReplacementRequest.updateOne({ _id: record._id, approvalLock: lock }, { $set: { approvalLock: null } })
      throw new AppError('The replacement employee no longer exists.', 409, undefined, 'REPLACEMENT_NOT_ELIGIBLE')
    }
    const assessment = await assessAssignment(replacementEmployee, shift)
    if (!assessment.eligible) {
      await ReplacementRequest.updateOne({ _id: record._id, approvalLock: lock }, { $set: { approvalLock: null } })
      throw new AppError('Replacement eligibility has changed.', 409, assessment.reasons.map((message) => ({ message })), 'REPLACEMENT_REVALIDATION_FAILED')
    }

    const transferred = await Shift.findOneAndUpdate(
      { _id: shift._id, employee: record.originalEmployee._id, status: SHIFT_STATUSES.SCHEDULED, startAt: { $gt: now } },
      { $set: { employee: record.replacementEmployee._id } },
      { new: true },
    )
    if (!transferred) {
      await ReplacementRequest.updateOne({ _id: record._id, approvalLock: lock }, { $set: { approvalLock: null } })
      throw new AppError('The shift changed while this request was being approved.', 409, undefined, 'SHIFT_CHANGED')
    }
    const updated = await ReplacementRequest.findOneAndUpdate(
      { _id: record._id, approvalLock: lock },
      { $set: { status: REPLACEMENT_STATUSES.APPROVED, approvalLock: null, managerDecision: { manager: request.user._id, notes: data.notes || '', decidedAt: now } } },
      { new: true },
    ).populate(POPULATE)
    await Promise.all([
      createNotifications([record.originalEmployee._id, record.replacementEmployee._id], { type: 'replacement-approved', title: 'Replacement approved', message: 'A Manager approved the replacement and the shift assignment was transferred.', replacementRequest: record._id, shift: transferred._id }),
      recordActivity({ actor: request.user._id, action: 'Assignment transferred', shift: transferred._id, replacementRequest: record._id, employee: record.replacementEmployee._id }),
    ])
    return response.status(200).json({ request: toManagerResponse(updated), shift: transferred })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  cancelReplacementRequest,
  createReplacementRequest,
  decideReplacementRequest,
  getReplacementRequest,
  listIncomingRequests,
  listManagerRequests,
  listMyRequests,
  respondToRequest,
}
