const path = require('path')
const dotenv = require('dotenv')
const app = require('./app')
const { connectDatabase } = require('./config/database')

dotenv.config({ path: path.resolve(__dirname, '../.env') })

function startServer() {
  const port = Number(process.env.PORT) || 5000
  const server = app.listen(port, () => {
    console.info(`ShiftSync API listening on port ${port}.`)
  })

  connectDatabase()

  return server
}

if (require.main === module) {
  startServer()
}

module.exports = {
  startServer,
}
