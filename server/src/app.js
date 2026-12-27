const cookieParser = require('cookie-parser')
const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const authRoutes = require('./routes/authRoutes')
const availabilityRoutes = require('./routes/availabilityRoutes')
const activityRoutes = require('./routes/activityRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const errorHandler = require('./middleware/errorHandler')
const notFound = require('./middleware/notFound')
const healthRoutes = require('./routes/healthRoutes')
const replacementRoutes = require('./routes/replacementRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const shiftRoutes = require('./routes/shiftRoutes')
const userRoutes = require('./routes/userRoutes')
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
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    origin(origin, callback) {
      if (!origin || getAllowedOrigins().includes(origin)) {
        return callback(null, true)
      }

      return callback(new AppError('This origin is not allowed by CORS policy.', 403))
    },
  }),
)
app.use(cookieParser(process.env.CSRF_COOKIE_SECRET))
app.use(express.json({ limit: '100kb' }))

app.use('/api', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/shifts', shiftRoutes)
app.use('/api/availability', availabilityRoutes)
app.use('/api/replacement-requests', replacementRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/activity', activityRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use(notFound)
app.use(errorHandler)

module.exports = app
