const mongoose = require('mongoose')

const connectionState = {
  attempt: 0,
  connectionPromise: null,
  lastError: null,
  retryTimer: null,
  uri: null,
}

const connectionDetails = {
  0: { status: 'disconnected', message: 'MongoDB is not connected.' },
  1: { status: 'connected', message: 'MongoDB connection is available.' },
  2: { status: 'connecting', message: 'MongoDB connection is being established.' },
  3: { status: 'disconnecting', message: 'MongoDB connection is closing.' },
}

function getPositiveInteger(name, fallback) {
  const value = Number(process.env[name])
  return Number.isSafeInteger(value) && value > 0 ? value : fallback
}

function getRetryPolicy() {
  return {
    baseDelayMs: getPositiveInteger('MONGODB_RETRY_BASE_DELAY_MS', 1000),
    maxAttempts: getPositiveInteger('MONGODB_CONNECT_MAX_ATTEMPTS', 3),
  }
}

function getDatabaseHealth() {
  const readyState = mongoose.connection.readyState
  if (connectionState.lastError) {
    return {
      status: 'failed',
      message: 'MongoDB is temporarily unavailable. The API is running in degraded mode and will retry shortly.',
    }
  }
  return connectionDetails[readyState] || connectionDetails[0]
}

function clearRetryTimer() {
  if (connectionState.retryTimer) {
    clearTimeout(connectionState.retryTimer)
    connectionState.retryTimer = null
  }
}

function scheduleRetry() {
  const { baseDelayMs, maxAttempts } = getRetryPolicy()
  if (!connectionState.uri || connectionState.retryTimer || connectionState.attempt >= maxAttempts) return
  const delay = Math.min(baseDelayMs * (2 ** (connectionState.attempt - 1)), 30000)
  connectionState.retryTimer = setTimeout(() => {
    connectionState.retryTimer = null
    connectDatabase(connectionState.uri, { isRetry: true })
  }, delay)
  connectionState.retryTimer.unref?.()
}

async function connectDatabase(uri = process.env.MONGODB_URI, { isRetry = false } = {}) {
  if (!uri) {
    clearRetryTimer()
    connectionState.uri = null
    connectionState.lastError = null
    console.warn('MONGODB_URI is not configured; API is starting in degraded mode.')
    return getDatabaseHealth()
  }
  if (mongoose.connection.readyState === 1) {
    clearRetryTimer()
    connectionState.lastError = null
    connectionState.attempt = 0
    return getDatabaseHealth()
  }
  if (connectionState.connectionPromise) return connectionState.connectionPromise

  connectionState.uri = uri
  if (!isRetry) {
    clearRetryTimer()
    connectionState.attempt = 0
  }
  connectionState.attempt += 1
  connectionState.connectionPromise = mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
    .then(() => {
      clearRetryTimer()
      connectionState.attempt = 0
      connectionState.lastError = null
      console.info('MongoDB connection established.')
      return getDatabaseHealth()
    })
    .catch(() => {
      connectionState.lastError = new Error('MongoDB unavailable')
      console.error('MongoDB connection attempt failed; API is continuing in degraded mode.')
      scheduleRetry()
      return getDatabaseHealth()
    })
    .finally(() => { connectionState.connectionPromise = null })
  return connectionState.connectionPromise
}

async function disconnectDatabase() {
  clearRetryTimer()
  connectionState.connectionPromise = null
  connectionState.attempt = 0
  connectionState.uri = null
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
}

mongoose.connection.on('error', () => { connectionState.lastError = new Error('MongoDB unavailable') })
mongoose.connection.on('connected', () => { connectionState.lastError = null })

module.exports = { connectDatabase, disconnectDatabase, getDatabaseHealth }
