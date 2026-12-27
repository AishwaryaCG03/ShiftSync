const { Activity } = require('../models/Activity')

async function listActivities(_request, response, next) {
  try {
    const activities = await Activity.find({})
      .populate('actor', 'fullName employeeId')
      .populate('references.employee', 'fullName employeeId')
      .populate('references.shift', 'shiftType startAt endAt')
      .populate('references.replacementRequest', 'status priority')
      .sort({ createdAt: -1 })
      .limit(100)
    return response.status(200).json({ activities })
  } catch (error) {
    return next(error)
  }
}

module.exports = { listActivities }
