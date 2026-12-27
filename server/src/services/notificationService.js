const { Notification } = require('../models/Notification')

async function createNotification({ recipient, type, title, message, shift, replacementRequest, dedupeKey }) {
  if (!recipient) return null
  const payload = {
    dedupeKey: dedupeKey || null,
    message,
    recipient,
    references: { replacementRequest: replacementRequest || null, shift: shift || null },
    title,
    type,
  }
  if (dedupeKey) {
    return Notification.findOneAndUpdate(
      { dedupeKey, recipient },
      { $setOnInsert: payload },
      { new: true, upsert: true },
    )
  }
  return Notification.create({
    ...payload,
  })
}

async function createNotifications(recipients, details) {
  const uniqueRecipients = [...new Set(recipients.filter(Boolean).map(String))]
  if (!uniqueRecipients.length) return []
  return Notification.insertMany(uniqueRecipients.map((recipient) => ({
    ...details,
    recipient,
    references: { replacementRequest: details.replacementRequest || null, shift: details.shift || null },
  })))
}

module.exports = { createNotification, createNotifications }
