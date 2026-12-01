// server/middleware/audit.js
const AuditLog = require('../models/AuditLog');

// Wraps res.json to log successful (2xx) actions automatically.
// Controllers set `res.locals.auditTargetId` and `res.locals.auditMeta` as needed.
exports.audit = (action, targetModel) => (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    // Only log once per response
    if (res.locals._auditLogged) return originalJson(body);

    // Skip error responses
    if (res.statusCode >= 400) return originalJson(body);

    res.locals._auditLogged = true;

    const targetId =
      res.locals.auditTargetId ||
      req.params.id ||
      body?.user?.id ||
      body?.user?._id ||
      body?._id ||
      body?.assignment?._id ||
      body?.subject?._id ||
      body?.rule?._id ||
      null;

    AuditLog.create({
      actor: req.user?._id,
      actorName: req.user?.fullName || 'Unknown',
      actorRole: req.user?.role || 'unknown',
      action,
      targetModel,
      targetId,
      metadata: res.locals.auditMeta || {},
      ip: req.ip,
      userAgent: req.get('user-agent'),
      success: true,
    }).catch((err) => console.error('[audit] log failed:', err.message));

    return originalJson(body);
  };

  next();
};