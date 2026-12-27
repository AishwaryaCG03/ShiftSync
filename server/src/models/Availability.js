const mongoose = require('mongoose')

const availabilitySchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startAt: { type: Date, required: true, index: true },
    endAt: { type: Date, required: true, index: true },
    isAllDay: { type: Boolean, default: false },
    note: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
)

availabilitySchema.path('endAt').validate(function validateEndAt(value) {
  return value && this.startAt && value > this.startAt
}, 'Unavailable end must be after start.')

availabilitySchema.index({ employee: 1, startAt: 1, endAt: 1 })

module.exports = {
  Availability: mongoose.models.Availability || mongoose.model('Availability', availabilitySchema),
}
