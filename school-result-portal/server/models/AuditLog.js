// server/models/AuditLog.js
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    actor:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String }, // denormalised for display even if user deleted
    actorRole: { type: String },
    action:    { type: String, required: true }, // e.g. 'user.create', 'result.approve'
    targetModel: { type: String },
    targetId:    { type: mongoose.Schema.Types.ObjectId },
    metadata:  { type: mongoose.Schema.Types.Mixed },
    ip:        { type: String },
    userAgent: { type: String },
    success:   { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actor: 1 });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);