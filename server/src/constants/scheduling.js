const APPLICATION_TIME_ZONE = 'Asia/Kolkata'

const SHIFT_TYPES = Object.freeze({
  MORNING: 'Morning',
  AFTERNOON: 'Afternoon',
  NIGHT: 'Night',
  CUSTOM: 'Custom',
})

const SHIFT_STATUSES = Object.freeze({
  SCHEDULED: 'Scheduled',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
})

const REPLACEMENT_PRIORITIES = Object.freeze({
  NORMAL: 'Normal',
  EMERGENCY: 'Emergency',
})

const REPLACEMENT_STATUSES = Object.freeze({
  PENDING: 'Pending',
  AWAITING_APPROVAL: 'Awaiting Approval',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  NO_MATCH: 'No Match',
})

const ACTIVE_REPLACEMENT_STATUSES = Object.freeze([
  REPLACEMENT_STATUSES.PENDING,
  REPLACEMENT_STATUSES.AWAITING_APPROVAL,
])

const SHIFT_PRESETS = Object.freeze({
  [SHIFT_TYPES.MORNING]: { startTime: '06:00', endTime: '14:00', crossesMidnight: false },
  [SHIFT_TYPES.AFTERNOON]: { startTime: '14:00', endTime: '22:00', crossesMidnight: false },
  [SHIFT_TYPES.NIGHT]: { startTime: '22:00', endTime: '06:00', crossesMidnight: true },
})

module.exports = {
  ACTIVE_REPLACEMENT_STATUSES,
  APPLICATION_TIME_ZONE,
  REPLACEMENT_PRIORITIES,
  REPLACEMENT_STATUSES,
  SHIFT_PRESETS,
  SHIFT_STATUSES,
  SHIFT_TYPES,
}
