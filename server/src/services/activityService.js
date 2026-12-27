const { Activity } = require('../models/Activity')

async function recordActivity({ actor, action, shift, replacementRequest, employee, metadata = {} }) {
  return Activity.create({
    actor,
    action,
    metadata,
    references: {
      employee: employee || null,
      replacementRequest: replacementRequest || null,
      shift: shift || null,
    },
  })
}

module.exports = { recordActivity }
