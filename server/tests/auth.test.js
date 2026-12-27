const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { MongoMemoryServer } = require('mongodb-memory-server')
const mongoose = require('mongoose')
const request = require('supertest')
const app = require('../src/app')
const { connectDatabase } = require('../src/config/database')
const { ACCOUNT_STATUSES, USER_ROLES, User } = require('../src/models/User')

const password = 'SecurePassword123!'
let mongoServer

function employeePayload(overrides = {}) {
  return {
    department: 'Operations',
    designation: 'Coordinator',
    email: 'employee@example.com',
    employeeId: 'EMP-001',
    fullName: 'Taylor Employee',
    maxWeeklyHours: 40,
    password,
    skills: ['Scheduling'],
    ...overrides,
  }
}

async function createUser(overrides = {}) {
  const {
    mustChangePassword = false,
    password: rawPassword = password,
    role = USER_ROLES.EMPLOYEE,
    status = ACCOUNT_STATUSES.ACTIVE,
    ...employeeOverrides
  } = overrides
  const values = employeePayload({ ...employeeOverrides, password: rawPassword })
  const passwordHash = await bcrypt.hash(values.password, 12)

  return User.create({
    ...values,
    mustChangePassword,
    passwordHash,
    role,
    status,
  })
}

async function createManager(overrides = {}) {
  return createUser({
    ...overrides,
    email: overrides.email || 'manager@example.com',
    employeeId: overrides.employeeId || 'MGR-001',
    fullName: overrides.fullName || 'Morgan Manager',
    role: USER_ROLES.MANAGER,
    mustChangePassword: false,
  })
}

async function getPreAuthToken(agent) {
  const response = await agent.get('/api/auth/csrf').expect(200)

  return response.body.csrfToken
}

async function login(agent, email, loginPassword = password) {
  const csrfToken = await getPreAuthToken(agent)
  const response = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', csrfToken)
    .send({ email, password: loginPassword })
    .expect(200)

  return response
}

function cookieByName(response, name) {
  const cookie = response.headers['set-cookie'].find((value) => value.startsWith(`${name}=`))

  return cookie?.split(';')[0]
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
})

afterEach(async () => {
  await User.deleteMany({})
})

afterAll(async () => {
  await mongoose.disconnect()
  await mongoServer.stop()
})

describe('authentication and account protection', () => {
  it('allows valid login without returning a password hash', async () => {
    await createManager()
    const agent = request.agent(app)
    const response = await login(agent, 'manager@example.com')

    expect(response.body.user).toMatchObject({
      email: 'manager@example.com',
      role: USER_ROLES.MANAGER,
    })
    expect(response.body.user.passwordHash).toBeUndefined()
    expect(response.headers['set-cookie'].some((value) => value.includes('shiftsync_session='))).toBe(true)
    expect(response.headers['set-cookie'].some((value) => value.includes('HttpOnly'))).toBe(true)
  })

  it('rejects an invalid password', async () => {
    await createUser()
    const agent = request.agent(app)
    const csrfToken = await getPreAuthToken(agent)

    const response = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'employee@example.com', password: 'WrongPassword123!' })
      .expect(401)

    expect(response.body.code).toBe('INVALID_CREDENTIALS')
  })

  it('validates required login fields', async () => {
    const agent = request.agent(app)
    const csrfToken = await getPreAuthToken(agent)

    const response = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({})
      .expect(422)

    expect(response.body.message).toBe('Request validation failed.')
  })

  it('rejects inactive accounts during login', async () => {
    await createUser({ status: ACCOUNT_STATUSES.INACTIVE })
    const agent = request.agent(app)
    const csrfToken = await getPreAuthToken(agent)

    const response = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'employee@example.com', password })
      .expect(403)

    expect(response.body.code).toBe('ACCOUNT_INACTIVE')
  })

  it('rejects missing and invalid pre-authentication CSRF tokens', async () => {
    await createUser()
    const withoutToken = request.agent(app)
    await withoutToken
      .post('/api/auth/login')
      .send({ email: 'employee@example.com', password })
      .expect(403)

    const invalidToken = request.agent(app)
    await getPreAuthToken(invalidToken)
    const response = await invalidToken
      .post('/api/auth/login')
      .set('X-CSRF-Token', 'not-the-issued-token')
      .send({ email: 'employee@example.com', password })
      .expect(403)

    expect(response.body.code).toBe('CSRF_INVALID')
  })

  it('requires a new Employee to change the temporary password before protected operations', async () => {
    const employee = await createUser({ mustChangePassword: true })
    const agent = request.agent(app)
    const loginResponse = await login(agent, employee.email)

    expect(loginResponse.body.user.mustChangePassword).toBe(true)

    const restricted = await agent.get('/api/users').expect(403)
    expect(restricted.body.code).toBe('PASSWORD_CHANGE_REQUIRED')

    const passwordResponse = await agent
      .patch('/api/users/me/password')
      .set('X-CSRF-Token', loginResponse.body.csrfToken)
      .send({ currentPassword: password, newPassword: 'UpdatedPassword123!' })
      .expect(200)

    expect(passwordResponse.body.user.mustChangePassword).toBe(false)

    const roleDenied = await agent.get('/api/users').expect(403)
    expect(roleDenied.body.code).toBe('FORBIDDEN')
  })

  it('rejects unauthorized and Employee access to Manager-only APIs', async () => {
    await request(app).get('/api/users').expect(401)

    const employee = await createUser()
    const agent = request.agent(app)
    await login(agent, employee.email)

    const response = await agent.get('/api/users').expect(403)
    expect(response.body.code).toBe('FORBIDDEN')
  })

  it('creates a hashed Employee account and rejects duplicate email and employee ID', async () => {
    const manager = await createManager()
    const agent = request.agent(app)
    const loginResponse = await login(agent, manager.email)
    const first = employeePayload({ email: 'new@example.com', employeeId: 'EMP-NEW' })

    await agent.post('/api/users').set('X-CSRF-Token', loginResponse.body.csrfToken).send(first).expect(201)

    const stored = await User.findOne({ email: 'new@example.com' }).select('+passwordHash')
    expect(stored.passwordHash).not.toBe(password)
    expect(await bcrypt.compare(password, stored.passwordHash)).toBe(true)
    expect(stored.mustChangePassword).toBe(true)

    const duplicateEmail = await agent
      .post('/api/users')
      .set('X-CSRF-Token', loginResponse.body.csrfToken)
      .send(employeePayload({ employeeId: 'EMP-OTHER', email: 'new@example.com' }))
      .expect(409)
    expect(duplicateEmail.body.code).toBe('DUPLICATE_RESOURCE')

    const duplicateId = await agent
      .post('/api/users')
      .set('X-CSRF-Token', loginResponse.body.csrfToken)
      .send(employeePayload({ employeeId: 'EMP-NEW', email: 'another@example.com' }))
      .expect(409)
    expect(duplicateId.body.code).toBe('DUPLICATE_RESOURCE')
  })

  it('rejects missing authenticated CSRF tokens and prevents role escalation', async () => {
    const manager = await createManager()
    const employee = await createUser({ email: 'person@example.com', employeeId: 'EMP-002' })
    const agent = request.agent(app)
    const employeeAgent = request.agent(app)
    const loginResponse = await login(agent, manager.email)
    const employeeLogin = await login(employeeAgent, employee.email)

    await agent.post('/api/users').send(employeePayload({ email: 'missing@example.com', employeeId: 'EMP-003' })).expect(403)

    const response = await agent
      .patch(`/api/users/${employee._id}`)
      .set('X-CSRF-Token', loginResponse.body.csrfToken)
      .send({ role: USER_ROLES.MANAGER })
      .expect(422)
    expect(response.body.message).toBe('Request validation failed.')

    const employeePrivilegeAttempt = await employeeAgent
      .patch(`/api/users/${employee._id}`)
      .set('X-CSRF-Token', employeeLogin.body.csrfToken)
      .send({ maxWeeklyHours: 1 })
      .expect(403)
    expect(employeePrivilegeAttempt.body.code).toBe('FORBIDDEN')

    const unchanged = await User.findById(employee._id)
    expect(unchanged.role).toBe(USER_ROLES.EMPLOYEE)
    expect(unchanged.maxWeeklyHours).toBe(40)
  })

  it('rejects an incorrect current password', async () => {
    const employee = await createUser()
    const agent = request.agent(app)
    const loginResponse = await login(agent, employee.email)

    const response = await agent
      .patch('/api/users/me/password')
      .set('X-CSRF-Token', loginResponse.body.csrfToken)
      .send({ currentPassword: 'NotTheCurrentPassword123!', newPassword: 'UpdatedPassword123!' })
      .expect(400)

    expect(response.body.code).toBe('INCORRECT_CURRENT_PASSWORD')
  })

  it('revokes all device sessions on logout', async () => {
    const manager = await createManager()
    const firstDevice = request.agent(app)
    const secondDevice = request.agent(app)
    const firstLogin = await login(firstDevice, manager.email)
    await login(secondDevice, manager.email)

    await firstDevice
      .post('/api/auth/logout')
      .set('X-CSRF-Token', firstLogin.body.csrfToken)
      .expect(204)

    await secondDevice.get('/api/auth/me').expect(401)
  })

  it('rejects a revoked token after a password change', async () => {
    const employee = await createUser()
    const agent = request.agent(app)
    const loginResponse = await login(agent, employee.email)
    const oldSessionCookie = cookieByName(loginResponse, 'shiftsync_session')

    await agent
      .patch('/api/users/me/password')
      .set('X-CSRF-Token', loginResponse.body.csrfToken)
      .send({ currentPassword: password, newPassword: 'UpdatedPassword123!' })
      .expect(200)

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', oldSessionCookie)
      .expect(401)
    expect(response.body.code).toBe('SESSION_REVOKED')
  })

  it('rejects expired authentication tokens', async () => {
    const employee = await createUser()
    const expiredToken = jwt.sign(
      { tokenVersion: employee.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: '-1s', jwtid: 'expired-session', subject: employee._id.toString() },
    )

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `shiftsync_session=${expiredToken}`)
      .expect(401)
    expect(response.body.code).toBe('INVALID_SESSION')
  })

  it('rejects a deactivated Employee session', async () => {
    const manager = await createManager()
    const employee = await createUser({ email: 'active@example.com', employeeId: 'EMP-004' })
    const managerAgent = request.agent(app)
    const employeeAgent = request.agent(app)
    const managerLogin = await login(managerAgent, manager.email)
    await login(employeeAgent, employee.email)

    await managerAgent
      .patch(`/api/users/${employee._id}/status`)
      .set('X-CSRF-Token', managerLogin.body.csrfToken)
      .send({ status: ACCOUNT_STATUSES.INACTIVE })
      .expect(200)

    const response = await employeeAgent.get('/api/auth/me').expect(403)
    expect(response.body.code).toBe('ACCOUNT_INACTIVE')
  })

  it('binds authenticated CSRF tokens to the exact JWT session jti', async () => {
    const manager = await createManager()
    const firstDevice = request.agent(app)
    const secondDevice = request.agent(app)
    const firstLogin = await login(firstDevice, manager.email)
    const secondLogin = await login(secondDevice, manager.email)
    const firstCsrfCookie = cookieByName(firstLogin, 'shiftsync_csrf')
    const secondSessionCookie = cookieByName(secondLogin, 'shiftsync_session')

    const response = await request(app)
      .post('/api/users')
      .set('Cookie', `${secondSessionCookie}; ${firstCsrfCookie}`)
      .set('X-CSRF-Token', firstLogin.body.csrfToken)
      .send(employeePayload({ email: 'bound@example.com', employeeId: 'EMP-BOUND' }))
      .expect(403)

    expect(response.body.code).toBe('CSRF_INVALID')
  })
})
