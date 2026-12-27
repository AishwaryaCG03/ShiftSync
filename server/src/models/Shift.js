const mongoose = require('mongoose')
const { SHIFT_STATUSES, SHIFT_TYPES } = require('../constants/scheduling')

function normalizeSkills(skills) {
  if (!Array.isArray(skills)) return []
  return [...new Set(skills.map((skill) => String(skill).trim()).filter(Boolean))]
}

const shiftSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    shiftType: { type: String, enum: Object.values(SHIFT_TYPES), required: true },
    startAt: { type: Date, required: true, index: true },
    endAt: { type: Date, required: true, index: true },
    department: { type: String, required: true, trim: true, maxlength: 100 },
    requiredSkills: { type: [String], default: [], set: normalizeSkills },
    workLocation: { type: String, required: true, trim: true, maxlength: 160 },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: Object.values(SHIFT_STATUSES), default: SHIFT_STATUSES.SCHEDULED, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
)

shiftSchema.path('endAt').validate(function validateEndAt(value) {
  return value && this.startAt && value > this.startAt
}, 'Shift end must be after shift start.')

shiftSchema.index({ employee: 1, startAt: 1, endAt: 1, status: 1 })
shiftSchema.index({ department: 1, shiftType: 1, startAt: 1, status: 1 })

module.exports = {
  Shift: mongoose.models.Shift || mongoose.model('Shift', shiftSchema),
}
