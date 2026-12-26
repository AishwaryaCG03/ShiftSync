const mongoose = require('mongoose')

const connectionState = {
  hasAttemptedConnection: false,
  lastError: null,
}

const connectionDetails = {
  0: {
    status: 'disconnected',
    message: 'MongoDB is not connected.',
  },
  1: {
    status: 'connected',
    message: 'MongoDB connection is available.',
  },
  2: {
    status: 'connecting',
    message: 'MongoDB connection is being established.',
  },
  3: {
    status: 'disconnecting',
    message: 'MongoDB connection is closing.',
  },
}

function getDatabaseHealth() {
  const readyState = mongoose.connection.readyState
  const health = connectionDetails[readyState] || connectionDetails[0]

  if (connectionState.lastError) {
    return {
      status: 'failed',
      message: 'MongoDB connection failed. The API remains available in degraded mode.',
    }
  }

  return health
}

async function connectDatabase(uri = process.env.MONGODB_URI) {
  connectionState.hasAttemptedConnection = true
  connectionState.lastError = null

  if (!uri) {
    console.warn('MONGODB_URI is not configured; API is starting in degraded mode.')
    return getDatabaseHealth()
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    })
    console.info('MongoDB connection established.')
  } catch (error) {
    connectionState.lastError = error
    console.error('MongoDB connection failed; API is continuing in degraded mode.')
  }

  return getDatabaseHealth()
}

mongoose.connection.on('error', (error) => {
  connectionState.lastError = error
})

mongoose.connection.on('connected', () => {
  connectionState.lastError = null
})

module.exports = {
  connectDatabase,
  getDatabaseHealth,
}
