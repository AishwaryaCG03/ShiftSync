const { getDatabaseHealth } = require('../config/database')

function getHealthStatus() {
  const database = getDatabaseHealth()
  const isDatabaseConnected = database.status === 'connected'

  return {
    httpStatus: isDatabaseConnected ? 200 : 503,
    body: {
      status: isDatabaseConnected ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      api: {
        status: 'available',
      },
      database,
    },
  }
}

module.exports = {
  getHealthStatus,
}
