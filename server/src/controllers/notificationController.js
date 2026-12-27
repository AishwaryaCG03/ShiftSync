const { Notification } = require('../models/Notification')

async function listNotifications(request, response, next) {
  try {
    const filter = { recipient: request.user._id }
    if (request.query.unread === 'true') filter.readAt = null
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(100)
    const unreadCount = await Notification.countDocuments({ recipient: request.user._id, readAt: null })
    return response.status(200).json({ notifications, unreadCount })
  } catch (error) {
    return next(error)
  }
}

async function markRead(request, response, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: request.params.id, recipient: request.user._id },
      { $set: { readAt: new Date() } },
      { new: true },
    )
    if (!notification) return response.status(404).json({ status: 'fail', code: 'NOTIFICATION_NOT_FOUND', message: 'Notification was not found.' })
    return response.status(200).json({ notification })
  } catch (error) {
    return next(error)
  }
}

async function markAllRead(request, response, next) {
  try {
    const result = await Notification.updateMany({ recipient: request.user._id, readAt: null }, { $set: { readAt: new Date() } })
    return response.status(200).json({ markedCount: result.modifiedCount })
  } catch (error) {
    return next(error)
  }
}

module.exports = { listNotifications, markAllRead, markRead }
