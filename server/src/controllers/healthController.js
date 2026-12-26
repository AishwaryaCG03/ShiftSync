const { getHealthStatus } = require('../services/healthService')

function getHealth(_request, response) {
  const health = getHealthStatus()

  return response.status(health.httpStatus).json(health.body)
}

module.exports = {
  getHealth,
}
