const mongoose = require('mongoose')

const activitySchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true, trim: true, maxlength: 120, index: true },
    references: {
      shift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', default: null },
      replacementRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ReplacementRequest', default: null },
      employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
)

activitySchema.index({ createdAt: -1 })

module.exports = {
  Activity: mongoose.models.Activity || mongoose.model('Activity', activitySchema),
}
