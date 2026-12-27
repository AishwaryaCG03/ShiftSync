const path = require('path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../.env') })

const app = require('./app')
const { connectDatabase, disconnectDatabase } = require('./config/database')

function startServer() {
  const port = Number(process.env.PORT) || 5000
  const server = app.listen(port, () => {
    console.info(`ShiftSync API listening on port ${port}.`)
  })

  connectDatabase()

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase()
      process.exit(0)
    })
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)

  return server
}

if (require.main === module) {
  startServer()
}

module.exports = {
  startServer,
}
