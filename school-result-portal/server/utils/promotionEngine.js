// server/utils/promotionEngine.js
const Result = require('../models/Result');
const User = require('../models/User');
const Class = require('../models/Class');
const PromotionRule = require('../models/PromotionRule');
const PromotionLog = require('../models/PromotionLog');

// Evaluate a single student against a rule.
const evaluateStudent = async ({ student, classId, session, term, rule }) => {
  const results = await Result.find({
    student: student._id,
    class: classId,
    session,
    term,
    status: 'published',
  }).populate('subject', 'name code isCore');

  if (!results.length) {
    return {
      student: student._id,
      outcome: 'retained',
      reason: 'No published results found',
      subjectCount: 0,
      average: 0,
      corePassed: null,
      credits: 0,
    };
  }

  const totalScore = results.reduce((sum, r) => sum + r.totalScore, 0);
  const average = totalScore / results.length;

  let corePassed = null;
  if (rule.requireCorePass) {
    const coreResults = results.filter((r) => r.subject?.isCore);
    corePassed =
      coreResults.length > 0 &&
      coreResults.every((r) => r.totalScore >= rule.minimumCoreScore);
  }

  const credits = results.filter(
    (r) => r.totalScore >= (rule.creditScore ?? 50)
  ).length;

  const base = {
    student: student._id,
    subjectCount: results.length,
    average: Number(average.toFixed(2)),
    corePassed,
    credits,
  };

  if (average < rule.minimumAverage) {
    return {
      ...base,
      outcome: 'retained',
      reason: `Average ${average.toFixed(1)}% below required ${rule.minimumAverage}%`,
    };
  }

  if (rule.requireCorePass && corePassed === false) {
    return {
      ...base,
      outcome: 'retained',
      reason: `Failed core requirement (min ${rule.minimumCoreScore} in all core subjects)`,
    };
  }

  if (rule.minimumCredits != null && credits < rule.minimumCredits) {
    return {
      ...base,
      outcome: 'retained',
      reason: `Only ${credits} credit(s); ${rule.minimumCredits} required`,
    };
  }

  return {
    ...base,
    outcome: 'promoted',
    reason: 'Met all promotion criteria',
  };
};

// Main entry — used by both dry-run preview and actual run.
exports.runPromotion = async ({ classId, session, term, dryRun, adminId, force }) => {
  const fromClass = await Class.findById(classId);
  if (!fromClass) throw Object.assign(new Error('Class not found'), { status: 404 });

  const rule = await PromotionRule.findOne({ fromClass: classId, session });
  if (!rule) {
    throw Object.assign(
      new Error(`No promotion rule configured for ${fromClass.name} in ${session}`),
      { status: 400 }
    );
  }

  // Guard 1: reject if any result in this class/session/term is still not published
  const pending = await Result.countDocuments({
    class: classId,
    session,
    term,
    status: { $ne: 'published' },
  });
  if (pending > 0) {
    throw Object.assign(
      new Error(
        `${pending} result(s) for ${fromClass.name} · ${term} ${session} are not yet published. ` +
          `Publish all results before running promotion.`
      ),
      { status: 400 }
    );
  }

  // Guard 2: require at least one published result overall
  const totalPublished = await Result.countDocuments({
    class: classId,
    session,
    term,
    status: 'published',
  });
  if (totalPublished === 0) {
    throw Object.assign(
      new Error(`No published results found for ${fromClass.name} · ${term} ${session}`),
      { status: 400 }
    );
  }

  // Guard 3: block re-run unless forced
  const existing = await PromotionLog.findOne({ session, fromClass: classId })
    .populate('runBy', 'fullName')
    .sort({ runAt: -1 });
  if (existing && !force && !dryRun) {
    throw Object.assign(
      new Error(
        `Promotion already ran for ${fromClass.name} in ${session} on ` +
          `${existing.runAt.toDateString()}. Enable "force re-run" to proceed anyway.`
      ),
      { status: 409 }
    );
  }

  // Evaluate all active students currently in this class
  const students = await User.find({
    role: 'student',
    currentClass: classId,
    isActive: true,
  }).select('_id fullName admissionNumber');

  if (!students.length) {
    throw Object.assign(
      new Error('No active students in this class'),
      { status: 400 }
    );
  }

  const outcomes = [];
  for (const s of students) {
    const ev = await evaluateStudent({ student: s, classId, session, term, rule });
    // SSS3 (nextClass = null) → graduating, not promoting
    if (ev.outcome === 'promoted' && !fromClass.nextClass) {
      ev.outcome = 'graduated';
      ev.reason = 'Completed SSS3 — graduated';
    }
    outcomes.push(ev);
  }

  const summary = {
    total: outcomes.length,
    promoted:  outcomes.filter((o) => o.outcome === 'promoted').length,
    retained:  outcomes.filter((o) => o.outcome === 'retained').length,
    graduated: outcomes.filter((o) => o.outcome === 'graduated').length,
  };

  const payload = {
    dryRun: Boolean(dryRun),
    fromClass,
    toClass: fromClass.nextClass || null,
    rule: rule.toObject(),
    summary,
    outcomes,
    existingRun: existing
      ? {
          _id: existing._id,
          runAt: existing.runAt,
          runBy: existing.runBy?.fullName || 'Unknown',
          term: existing.term,
          summary: existing.summary,
        }
      : null,
  };

  if (dryRun) return payload;

  // ── APPLY ──
  // Promoted students move. Graduates stay put (still marked graduated in log).
  for (const o of outcomes) {
    if (o.outcome === 'promoted') {
      await User.updateOne(
        { _id: o.student },
        { currentClass: fromClass.nextClass }
      );
    }
  }

  // Persist audit log
  const log = await PromotionLog.create({
    session,
    term,
    fromClass: classId,
    toClass: fromClass.nextClass || null,
    ruleSnapshot: {
      minimumAverage: rule.minimumAverage,
      requireCorePass: rule.requireCorePass,
      minimumCoreScore: rule.minimumCoreScore,
      minimumCredits: rule.minimumCredits,
      creditScore: rule.creditScore,
    },
    summary,
    outcomes: outcomes.map((o) => ({
      student: o.student,
      outcome: o.outcome,
      reason: o.reason,
      subjectCount: o.subjectCount,
      average: o.average,
      corePassed: o.corePassed,
      credits: o.credits,
    })),
    runBy: adminId,
    runAt: new Date(),
  });

  return { ...payload, logId: log._id };
};