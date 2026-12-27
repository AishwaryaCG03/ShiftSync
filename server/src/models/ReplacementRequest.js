const mongoose = require('mongoose')
const {
  ACTIVE_REPLACEMENT_STATUSES,
  REPLACEMENT_PRIORITIES,
  REPLACEMENT_STATUSES,
} = require('../constants/scheduling')

const candidateResponseSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    response: { type: String, enum: ['Queued', 'Offered', 'Accepted', 'Rejected'], default: 'Queued' },
    respondedAt: { type: Date },
  },
  { _id: false },
)

const replacementRequestSchema = new mongoose.Schema(
  {
    originalEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalShift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', required: true },
    replacementEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    reason: { type: String, required: true, trim: true, minlength: 5, maxlength: 1000 },
    priority: { type: String, enum: Object.values(REPLACEMENT_PRIORITIES), default: REPLACEMENT_PRIORITIES.NORMAL },
    candidateResponses: { type: [candidateResponseSchema], default: [] },
    status: { type: String, enum: Object.values(REPLACEMENT_STATUSES), default: REPLACEMENT_STATUSES.PENDING, index: true },
    managerDecision: {
      manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      notes: { type: String, trim: true, maxlength: 1000, default: '' },
      decidedAt: { type: Date, default: null },
    },
    matchingSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
    expiresAt: { type: Date, required: true, index: true },
    approvalLock: { type: String, default: null, select: false },
  },
  { timestamps: true },
)

replacementRequestSchema.index(
  { originalShift: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ACTIVE_REPLACEMENT_STATUSES } },
  },
)
replacementRequestSchema.index({ status: 1, createdAt: -1 })

module.exports = {
  ReplacementRequest: mongoose.models.ReplacementRequest || mongoose.model('ReplacementRequest', replacementRequestSchema),
}
