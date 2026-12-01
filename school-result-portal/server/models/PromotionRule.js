// server/models/PromotionRule.js
const mongoose = require('mongoose');

const promotionRuleSchema = new mongoose.Schema(
  {
    fromClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    session:   { type: String, required: true, trim: true },

    minimumAverage:   { type: Number, required: true, min: 0, max: 100 },
    requireCorePass:  { type: Boolean, default: false },
    minimumCoreScore: { type: Number, default: 50, min: 0, max: 100 },
    minimumCredits:   { type: Number, default: null, min: 0 },
    creditScore:      { type: Number, default: 50, min: 0, max: 100 },
  },
  { timestamps: true }
);

// One rule per class per session
promotionRuleSchema.index({ fromClass: 1, session: 1 }, { unique: true });

module.exports = mongoose.model('PromotionRule', promotionRuleSchema);