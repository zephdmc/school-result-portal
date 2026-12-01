// server/controllers/promotionController.js
const PromotionRule = require('../models/PromotionRule');
const PromotionLog = require('../models/PromotionLog');
const User = require('../models/User');
const { runPromotion } = require('../utils/promotionEngine');

// ───────── RULES ─────────

// POST /api/promotions/rules  (upsert per class+session)
exports.upsertRule = async (req, res, next) => {
  try {
    const {
      fromClass,
      session,
      minimumAverage,
      requireCorePass,
      minimumCoreScore,
      minimumCredits,
      creditScore,
    } = req.body;

    if (!fromClass || !session) {
      res.status(400);
      throw new Error('fromClass and session are required');
    }
    if (minimumAverage == null || minimumAverage < 0 || minimumAverage > 100) {
      res.status(400);
      throw new Error('minimumAverage must be between 0 and 100');
    }

    const rule = await PromotionRule.findOneAndUpdate(
      { fromClass, session },
      {
        fromClass,
        session,
        minimumAverage,
        requireCorePass: Boolean(requireCorePass),
        minimumCoreScore: minimumCoreScore ?? 50,
        minimumCredits: minimumCredits ?? null,
        creditScore: creditScore ?? 50,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate('fromClass', 'name level');

    res.json({ message: 'Rule saved', rule });
  } catch (err) { next(err); }
};

// GET /api/promotions/rules?session=
exports.listRules = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.session) filter.session = req.query.session;
    const rules = await PromotionRule.find(filter)
      .populate('fromClass', 'name level nextClass')
      .sort({ session: -1, 'fromClass.name': 1 });
    res.json({ count: rules.length, rules });
  } catch (err) { next(err); }
};

// DELETE /api/promotions/rules/:id
exports.deleteRule = async (req, res, next) => {
  try {
    const rule = await PromotionRule.findByIdAndDelete(req.params.id);
    if (!rule) {
      res.status(404);
      throw new Error('Rule not found');
    }
    res.json({ message: 'Rule deleted' });
  } catch (err) { next(err); }
};

// ───────── RUN / PREVIEW ─────────

// POST /api/promotions/preview  { classId, session, term }
exports.preview = async (req, res, next) => {
  try {
    const { classId, session, term } = req.body;
    if (!classId || !session || !term) {
      res.status(400);
      throw new Error('classId, session, term are required');
    }

    const result = await runPromotion({
      classId,
      session,
      term,
      dryRun: true,
      adminId: req.user._id,
      force: true, // preview always allowed
    });

    // Populate student details for display
    const ids = result.outcomes.map((o) => o.student);
    const users = await User.find({ _id: { $in: ids } }).select(
      'fullName admissionNumber'
    );
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    const enriched = result.outcomes.map((o) => ({
      ...o,
      student: userMap.get(o.student.toString()) || { fullName: 'Unknown', admissionNumber: '—' },
    }));

    res.json({ ...result, outcomes: enriched });
  } catch (err) {
    if (!res.statusCode || res.statusCode === 200) res.status(err.status || 500);
    next(err);
  }
};

// POST /api/promotions/run  { classId, session, term, force }
exports.execute = async (req, res, next) => {
  try {
    const { classId, session, term, force } = req.body;
    if (!classId || !session || !term) {
      res.status(400);
      throw new Error('classId, session, term are required');
    }

    const result = await runPromotion({
      classId,
      session,
      term,
      dryRun: false,
      adminId: req.user._id,
      force: Boolean(force),
    });
    res.locals.auditMeta = { summary: result.summary, fromClass: result.fromClass.name, toClass: result.toClass?.name || 'GRADUATION' };
    res.json({
      message: `Promotion complete. ${result.summary.promoted} promoted, ` +
        `${result.summary.retained} retained, ${result.summary.graduated} graduated.`,
      summary: result.summary,
      fromClass: result.fromClass,
      toClass: result.toClass,
      logId: result.logId,
    });
  } catch (err) {
    if (!res.statusCode || res.statusCode === 200) res.status(err.status || 500);
    next(err);
  }
};

// ───────── LOGS ─────────

// GET /api/promotions/logs
exports.listLogs = async (req, res, next) => {
  try {
    const logs = await PromotionLog.find()
      .populate('fromClass', 'name')
      .populate('toClass', 'name')
      .populate('runBy', 'fullName')
      .sort({ runAt: -1 })
      .limit(50);
    res.json({ count: logs.length, logs });
  } catch (err) { next(err); }
};

// GET /api/promotions/logs/:id
exports.getLog = async (req, res, next) => {
  try {
    const log = await PromotionLog.findById(req.params.id)
      .populate('fromClass', 'name')
      .populate('toClass', 'name')
      .populate('runBy', 'fullName')
      .populate('outcomes.student', 'fullName admissionNumber');

    if (!log) {
      res.status(404);
      throw new Error('Log not found');
    }
    res.json({ log });
  } catch (err) { next(err); }
};