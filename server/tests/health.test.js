const request = require('supertest')
const mongoose = require('mongoose')
const app = require('../src/app')

describe('GET /api/health', () => {
  it('returns a truthful degraded response without a MongoDB connection', async () => {
    expect(mongoose.connection.readyState).toBe(0)

    const response = await request(app)
      .get('/api/health')
      .expect('Content-Type', /json/)
      .expect(503)

    expect(response.body).toMatchObject({
      status: 'degraded',
      api: {
        status: 'available',
      },
      database: {
        status: 'disconnected',
        message: 'MongoDB is not connected.',
      },
    })
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false)
  })
})
