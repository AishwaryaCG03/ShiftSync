const bcrypt = require('bcryptjs')
const { MongoMemoryServer } = require('mongodb-memory-server')
const mongoose = require('mongoose')
const request = require('supertest')
const app = require('../src/app')
const { connectDatabase } = require('../src/config/database')
const { Availability } = require('../src/models/Availability')
const { Activity } = require('../src/models/Activity')
const { Notification } = require('../src/models/Notification')
const { ReplacementRequest } = require('../src/models/ReplacementRequest')
const { Shift } = require('../src/models/Shift')
const { ACCOUNT_STATUSES, USER_ROLES, User } = require('../src/models/User')
const { findReplacementCandidates } = require('../src/services/replacementMatchingService')
const { assessAssignment, getWeeklyWorkload } = require('../src/services/schedulingService')
const { localDateTimeToUtc } = require('../src/utils/schedulingTime')

const password = 'SecurePassword123!'
let mongoServer

async function createUser(values = {}) {
  const passwordHash = await bcrypt.hash(password, 10)
  return User.create({
    department: 'Engineering',
    designation: 'Developer',
    email: `employee-${Math.random()}@example.com`,
    employeeId: `EMP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    fullName: 'Test Employee',
    maxWeeklyHours: 40,
    passwordHash,
    role: USER_ROLES.EMPLOYEE,
    skills: ['JavaScript', 'Support'],
    status: ACCOUNT_STATUSES.ACTIVE,
    ...values,
  })
}

async function csrfLogin(agent, email) {
  const csrf = await agent.get('/api/auth/csrf').expect(200)
  return agent.post('/api/auth/login').set('X-CSRF-Token', csrf.body.csrfToken).send({ email, password }).expect(200)
}

function futureShift(employee, values = {}) {
  return {
    createdBy: employee._id,
    department: 'Engineering',
    employee: employee._id,
    endAt: localDateTimeToUtc('2035-02-05', '14:00'),
    requiredSkills: ['JavaScript'],
    shiftType: 'Morning',
    startAt: localDateTimeToUtc('2035-02-05', '06:00'),
    status: 'Scheduled',
    workLocation: 'Office',
    ...values,
  }
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
})

afterEach(async () => {
  await Promise.all([User.deleteMany({}), Shift.deleteMany({}), Availability.deleteMany({}), ReplacementRequest.deleteMany({}), Notification.deleteMany({}), Activity.deleteMany({})])
})

afterAll(async () => {
  await mongoose.disconnect()
  await mongoServer.stop()
})

describe('scheduling eligibility and matching', () => {
  it('rejects overlapping shifts, skill mismatches, weekly-limit violations, and unavailability', async () => {
    const employee = await createUser()
    const first = await Shift.create(futureShift(employee))
    const overlap = await assessAssignment(employee, { ...futureShift(employee), startAt: localDateTimeToUtc('2035-02-05', '10:00'), endAt: localDateTimeToUtc('2035-02-05', '18:00') })
    expect(overlap.eligible).toBe(false)
    expect(overlap.reasons).toContain('Employee already has an overlapping shift.')

    const mismatch = await assessAssignment(employee, { ...futureShift(employee), startAt: localDateTimeToUtc('2035-02-06', '06:00'), endAt: localDateTimeToUtc('2035-02-06', '14:00'), requiredSkills: ['Python'] })
    expect(mismatch.reasons).toContain('Employee is missing one or more required skills.')

    employee.maxWeeklyHours = 8
    await employee.save()
    const capacity = await assessAssignment(employee, { ...futureShift(employee), startAt: localDateTimeToUtc('2035-02-06', '06:00'), endAt: localDateTimeToUtc('2035-02-06', '14:00') })
    expect(capacity.reasons).toContain('Shift would exceed the employee weekly working-hour limit.')

    await Availability.create({ employee: employee._id, startAt: localDateTimeToUtc('2035-02-07', '06:00'), endAt: localDateTimeToUtc('2035-02-07', '14:00') })
    const unavailable = await assessAssignment(employee, { ...futureShift(employee), startAt: localDateTimeToUtc('2035-02-07', '06:00'), endAt: localDateTimeToUtc('2035-02-07', '14:00') })
    expect(unavailable.reasons).toContain('Employee is unavailable during this shift.')
    expect(first.status).toBe('Scheduled')
  })

  it('calculates overnight and week-boundary hours in Asia/Kolkata', async () => {
    const employee = await createUser()
    await Shift.create(futureShift(employee, {
      startAt: localDateTimeToUtc('2035-02-04', '22:00'), // Sunday local time
      endAt: localDateTimeToUtc('2035-02-05', '06:00'), // Monday local time
      shiftType: 'Night',
    }))
    const previousWeek = await getWeeklyWorkload(employee._id, localDateTimeToUtc('2035-02-04', '12:00'))
    const nextWeek = await getWeeklyWorkload(employee._id, localDateTimeToUtc('2035-02-05', '12:00'))
    expect(previousWeek.hours).toBe(2)
    expect(nextWeek.hours).toBe(6)
  })

  it('ranks eligible candidates by projected workload and excludes inactive/original users', async () => {
    const original = await createUser({ employeeId: 'EMP-ORIGINAL', fullName: 'Original Employee' })
    const lowerWorkload = await createUser({ employeeId: 'EMP-A', fullName: 'A Candidate' })
    const higherWorkload = await createUser({ employeeId: 'EMP-B', fullName: 'B Candidate' })
    await createUser({ employeeId: 'EMP-C', status: ACCOUNT_STATUSES.INACTIVE, fullName: 'Inactive Candidate' })
    await Shift.create(futureShift(higherWorkload, { startAt: localDateTimeToUtc('2035-02-03', '06:00'), endAt: localDateTimeToUtc('2035-02-03', '14:00') }))
    const shift = await Shift.create(futureShift(original))

    const match = await findReplacementCandidates(shift)
    expect(match.candidates.map((candidate) => candidate.employee.employeeId)).toEqual(['EMP-A', 'EMP-B'])
    expect(match.candidates[0].rank).toBe(1)
    expect(match.candidates[0].reasons).toContain('All required skills matched.')
    expect(match.candidates.some((candidate) => candidate.employee._id.equals(original._id))).toBe(false)
    expect(match.candidates.some((candidate) => candidate.employee.employeeId === 'EMP-C')).toBe(false)
    expect(lowerWorkload.status).toBe(ACCOUNT_STATUSES.ACTIVE)
  })
})

describe('protected shift and replacement APIs', () => {
  it('returns populated employee details and interval-overlap shifts for a selected Manager week', async () => {
    const manager = await createUser({ email: 'manager-week@example.com', employeeId: 'MGR-WEEK', role: USER_ROLES.MANAGER })
    const employee = await createUser({ email: 'week-employee@example.com', employeeId: 'EMP-WEEK', fullName: 'Week Employee' })
    await Shift.create(futureShift(employee, {
      createdBy: manager._id,
      shiftType: 'Night',
      startAt: localDateTimeToUtc('2035-02-04', '22:00'),
      endAt: localDateTimeToUtc('2035-02-05', '06:00'),
    }))
    const agent = request.agent(app)
    await csrfLogin(agent, manager.email)

    const response = await agent
      .get('/api/shifts')
      .query({ start: localDateTimeToUtc('2035-02-05').toISOString(), end: localDateTimeToUtc('2035-02-12').toISOString() })
      .expect(200)

    expect(response.body.shifts).toHaveLength(1)
    expect(response.body.shifts[0].employee).toMatchObject({ employeeId: 'EMP-WEEK', fullName: 'Week Employee' })
  })

  it('excludes cancelled shifts and includes employees with zero scheduled hours in workload fixtures', async () => {
    const scheduled = await createUser({ employeeId: 'EMP-WORKED' })
    const unscheduled = await createUser({ employeeId: 'EMP-ZERO' })
    await Shift.create(futureShift(scheduled))
    await Shift.create(futureShift(scheduled, {
      endAt: localDateTimeToUtc('2035-02-06', '14:00'),
      startAt: localDateTimeToUtc('2035-02-06', '06:00'),
      status: 'Cancelled',
    }))

    const scheduledWorkload = await getWeeklyWorkload(scheduled._id, localDateTimeToUtc('2035-02-05'))
    const zeroWorkload = await getWeeklyWorkload(unscheduled._id, localDateTimeToUtc('2035-02-05'))
    expect(scheduledWorkload.hours).toBe(8)
    expect(zeroWorkload.hours).toBe(0)
  })

  it('allows a Manager to assign a shift and blocks Employee assignment', async () => {
    const manager = await createUser({ email: 'manager-scheduling@example.com', employeeId: 'MGR-SCHED', role: USER_ROLES.MANAGER, fullName: 'Scheduling Manager' })
    const employee = await createUser({ email: 'assigned@example.com', employeeId: 'EMP-ASSIGNED' })
    const managerAgent = request.agent(app)
    const employeeAgent = request.agent(app)
    const managerLogin = await csrfLogin(managerAgent, manager.email)
    const employeeLogin = await csrfLogin(employeeAgent, employee.email)
    const payload = { employeeId: employee._id.toString(), shiftType: 'Morning', date: '2035-02-05', department: 'Engineering', requiredSkills: ['JavaScript'], workLocation: 'Office' }

    const created = await managerAgent.post('/api/shifts').set('X-CSRF-Token', managerLogin.body.csrfToken).send(payload).expect(201)
    expect(created.body.shift.shiftType).toBe('Morning')
    expect(created.body.shift.startAt).toBeDefined()
    await employeeAgent.post('/api/shifts').set('X-CSRF-Token', employeeLogin.body.csrfToken).send(payload).expect(403)
  })

  it('transfers an accepted replacement only after Manager approval and prevents duplicate requests', async () => {
    const manager = await createUser({ email: 'manager-workflow@example.com', employeeId: 'MGR-WORK', role: USER_ROLES.MANAGER, fullName: 'Workflow Manager' })
    const original = await createUser({ email: 'original@example.com', employeeId: 'EMP-ORIG' })
    const candidate = await createUser({ email: 'candidate@example.com', employeeId: 'EMP-CAND' })
    const shift = await Shift.create(futureShift(original, { createdBy: manager._id }))
    const originalAgent = request.agent(app)
    const candidateAgent = request.agent(app)
    const managerAgent = request.agent(app)
    const originalLogin = await csrfLogin(originalAgent, original.email)
    const candidateLogin = await csrfLogin(candidateAgent, candidate.email)
    const managerLogin = await csrfLogin(managerAgent, manager.email)

    const created = await originalAgent
      .post('/api/replacement-requests')
      .set('X-CSRF-Token', originalLogin.body.csrfToken)
      .send({ shiftId: shift._id.toString(), reason: 'Medical appointment', priority: 'Normal' })
      .expect(201)
    await originalAgent
      .post('/api/replacement-requests')
      .set('X-CSRF-Token', originalLogin.body.csrfToken)
      .send({ shiftId: shift._id.toString(), reason: 'Second request', priority: 'Normal' })
      .expect(409)

    await candidateAgent
      .post(`/api/replacement-requests/${created.body.request._id}/respond`)
      .set('X-CSRF-Token', candidateLogin.body.csrfToken)
      .send({ response: 'Accepted' })
      .expect(200)
    expect(String((await Shift.findById(shift._id)).employee)).toBe(String(original._id))

    await managerAgent
      .patch(`/api/replacement-requests/${created.body.request._id}/decision`)
      .set('X-CSRF-Token', managerLogin.body.csrfToken)
      .send({ decision: 'Approved' })
      .expect(200)
    expect(String((await Shift.findById(shift._id)).employee)).toBe(String(candidate._id))
  })

  it('persists recipient-scoped notifications and prevents another authenticated user reading them', async () => {
    const recipient = await createUser({ email: 'notification-recipient@example.com', employeeId: 'EMP-NOTIFY-A' })
    const other = await createUser({ email: 'notification-other@example.com', employeeId: 'EMP-NOTIFY-B' })
    const notification = await Notification.create({
      message: 'You have a new shift.',
      recipient: recipient._id,
      title: 'Shift assigned',
      type: 'shift-assigned',
    })
    const recipientAgent = request.agent(app)
    const otherAgent = request.agent(app)
    const recipientLogin = await csrfLogin(recipientAgent, recipient.email)
    const otherLogin = await csrfLogin(otherAgent, other.email)

    const inbox = await recipientAgent.get('/api/notifications').expect(200)
    expect(inbox.body.unreadCount).toBe(1)
    expect(inbox.body.notifications[0]._id).toBe(String(notification._id))

    await otherAgent.patch(`/api/notifications/${notification._id}/read`).set('X-CSRF-Token', otherLogin.body.csrfToken).expect(404)
    await recipientAgent.patch(`/api/notifications/${notification._id}/read`).set('X-CSRF-Token', recipientLogin.body.csrfToken).expect(200)
    expect((await Notification.findById(notification._id)).readAt).not.toBeNull()
  })
})
