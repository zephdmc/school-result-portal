// server/models/PromotionLog.js
const mongoose = require('mongoose');

const outcomeSchema = new mongoose.Schema(
  {
    student:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    outcome:      { type: String, enum: ['promoted', 'retained', 'graduated'], required: true },
    reason:       { type: String },
    subjectCount: { type: Number, default: 0 },
    average:      { type: Number, default: 0 },
    corePassed:   { type: Boolean, default: null },
    credits:      { type: Number, default: 0 },
  },
  { _id: false }
);

const promotionLogSchema = new mongoose.Schema(
  {
    session: { type: String, required: true },
    term:    { type: String, required: true },
    fromClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    toClass:   { type: mongoose.Schema.Types.ObjectId, ref: 'Class', default: null },

    ruleSnapshot: {
      minimumAverage: Number,
      requireCorePass: Boolean,
      minimumCoreScore: Number,
      minimumCredits: Number,
      creditScore: Number,
    },

    summary: {
      total:     { type: Number, default: 0 },
      promoted:  { type: Number, default: 0 },
      retained:  { type: Number, default: 0 },
      graduated: { type: Number, default: 0 },
    },

    outcomes: [outcomeSchema],

    runBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    runAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

promotionLogSchema.index({ session: 1, fromClass: 1 });

module.exports = mongoose.model('PromotionLog', promotionLogSchema);