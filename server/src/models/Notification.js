const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true, trim: true, maxlength: 80 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    dedupeKey: { type: String, default: null, select: false },
    readAt: { type: Date, default: null, index: true },
    references: {
      shift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', default: null },
      replacementRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ReplacementRequest', default: null },
    },
  },
  { timestamps: true },
)

notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 })
notificationSchema.index({ recipient: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } })

module.exports = {
  Notification: mongoose.models.Notification || mongoose.model('Notification', notificationSchema),
}
