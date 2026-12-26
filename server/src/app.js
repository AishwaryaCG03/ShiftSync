const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const errorHandler = require('./middleware/errorHandler')
const notFound = require('./middleware/notFound')
const healthRoutes = require('./routes/healthRoutes')
const AppError = require('./utils/AppError')

function getAllowedOrigins() {
  return (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

const app = express()

app.disable('x-powered-by')
app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || getAllowedOrigins().includes(origin)) {
        return callback(null, true)
      }

      return callback(new AppError('This origin is not allowed by CORS policy.', 403))
    },
  }),
)
app.use(express.json({ limit: '100kb' }))

app.use('/api', healthRoutes)
app.use(notFound)
app.use(errorHandler)

module.exports = app
