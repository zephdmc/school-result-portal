
const AuditLog = require('../models/AuditLog');

// GET /api/users/audit-log?page=1&limit=30&action=user.create
exports.getAuditLog = async (req, res, next) => {
  try {
    // Pagination
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 30)
    );

    const skip = (page - 1) * limit;

    // Optional action filter
    const filter = {};

    if (req.query.action && req.query.action.trim()) {
      filter.action = req.query.action.trim();
    }

    // Fetch logs, total count, and available actions
    const [logs, total, actions] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      AuditLog.countDocuments(filter),

      AuditLog.distinct('action'),
    ]);

    const pages = Math.max(1, Math.ceil(total / limit));

    res.status(200).json({
      success: true,
      logs,
      actions: actions.sort(),
      page,
      pages,
      total,
    });
  } catch (error) {
    next(error);
  }
};
