// server/controllers/resultController.js
const Result = require('../models/Result');
const TeacherAssignment = require('../models/TeacherAssignment');
const User = require('../models/User');
const { calculateGrade, computeTotal } = require('../utils/gradeCalculator');
const { computeResultSummary } = require('../utils/resultSummary');
// ─────────────── TEACHER: BATCH SAVE DRAFTS ───────────────
// POST /api/results/batch
// { assignmentId, term, records: [{ studentId, caScore, examScore }] }
exports.batchSave = async (req, res, next) => {
  try {
    const { assignmentId, term, records } = req.body;

    if (!assignmentId || !term || !Array.isArray(records)) {
      res.status(400);
      throw new Error('assignmentId, term, and records[] are required');
    }

    const assignment = await TeacherAssignment.findById(assignmentId);
    if (!assignment) {
      res.status(404);
      throw new Error('Assignment not found');
    }

    if (req.user.role === 'teacher' &&
        assignment.teacher.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('You are not assigned to this subject/class');
    }

    const studentsInClass = await User.find({
      role: 'student',
      currentClass: assignment.class,
      isActive: true,
    }).select('_id');
    const validIds = new Set(studentsInClass.map((s) => s._id.toString()));

    const saved = [];
    const skipped = [];

    for (const rec of records) {
      const { studentId } = rec;
      if (!studentId || !validIds.has(studentId.toString())) {
        skipped.push({ studentId, reason: 'Student not in this class' });
        continue;
      }

      const ca = Number(rec.caScore);
      const exam = Number(rec.examScore);
      if (Number.isNaN(ca) || Number.isNaN(exam)) {
        skipped.push({ studentId, reason: 'Scores must be numbers' });
        continue;
      }
      if (ca < 0 || ca > 30) {
        skipped.push({ studentId, reason: 'CA must be 0–30' });
        continue;
      }
      if (exam < 0 || exam > 70) {
        skipped.push({ studentId, reason: 'Exam must be 0–70' });
        continue;
      }

      const existing = await Result.findOne({
        student: studentId,
        subject: assignment.subject,
        class: assignment.class,
        session: assignment.session,
        term,
      });

      if (existing && !['draft', 'rejected'].includes(existing.status)) {
        skipped.push({
          studentId,
          reason: `Already ${existing.status} — cannot edit`,
        });
        continue;
      }

      const totalScore = computeTotal(ca, exam);
      const { grade } = calculateGrade(totalScore);

      const result = await Result.findOneAndUpdate(
        {
          student: studentId,
          subject: assignment.subject,
          class: assignment.class,
          session: assignment.session,
          term,
        },
        {
          caScore: ca,
          examScore: exam,
          totalScore,
          grade,
          status: 'draft',
          enteredBy: req.user._id,
          rejectionReason: undefined,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      saved.push({ studentId, resultId: result._id });
    }

    res.json({
      message: `Saved ${saved.length}, skipped ${skipped.length}`,
      saved: saved.length,
      skipped,
    });
  } catch (err) { next(err); }
};

// ─────────────── TEACHER: SUBMIT FOR APPROVAL ───────────────
// POST /api/results/submit
// { assignmentId, term }
exports.submitBatch = async (req, res, next) => {
  try {
    const { assignmentId, term } = req.body;
    const assignment = await TeacherAssignment.findById(assignmentId);
    if (!assignment) {
      res.status(404);
      throw new Error('Assignment not found');
    }
    if (assignment.teacher.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('You are not assigned to this subject/class');
    }

    const outcome = await Result.updateMany(
      {
        subject: assignment.subject,
        class: assignment.class,
        session: assignment.session,
        term,
        enteredBy: req.user._id,
        status: 'draft',
      },
      { status: 'submitted' }
    );

    if (outcome.modifiedCount === 0) {
      res.status(400);
      throw new Error('No drafts found to submit. Save some results first.');
    }

    res.json({
      message: `${outcome.modifiedCount} result(s) submitted for approval`,
      submitted: outcome.modifiedCount,
    });
  } catch (err) { next(err); }
};

// ─────────────── ADMIN: LIST RESULTS BY STATUS ───────────────
// GET /api/results?status=submitted&session=&term=
exports.listByStatus = async (req, res, next) => {
  try {
    const { status, session, term } = req.query;
    if (!status) {
      res.status(400);
      throw new Error('status query parameter required');
    }
    const valid = ['draft', 'submitted', 'approved', 'published', 'rejected'];
    if (!valid.includes(status)) {
      res.status(400);
      throw new Error(`Invalid status. Use one of: ${valid.join(', ')}`);
    }

    const filter = { status };
    if (session) filter.session = session;
    if (term) filter.term = term;

    const results = await Result.find(filter)
      .populate('student', 'fullName admissionNumber')
      .populate('subject', 'name code')
      .populate('class', 'name')
      .populate('enteredBy', 'fullName')
      .sort({ 'class.name': 1, 'subject.name': 1, 'student.fullName': 1 });

    res.json({ count: results.length, results });
  } catch (err) { next(err); }
};

// ─────────────── ADMIN: APPROVE / REJECT / PUBLISH ───────────────
// POST /api/results/approve  { resultIds: [] }
exports.approve = async (req, res, next) => {
  try {
    const { resultIds } = req.body;
    if (!Array.isArray(resultIds) || !resultIds.length) {
      res.status(400);
      throw new Error('resultIds[] is required');
    }

    const outcome = await Result.updateMany(
      { _id: { $in: resultIds }, status: 'submitted' },
      {
        status: 'approved',
        approvedBy: req.user._id,
        approvedAt: new Date(),
        rejectionReason: undefined,
      }
      );
      res.locals.auditMeta = { count: outcome.modifiedCount };
    res.json({ message: `${outcome.modifiedCount} result(s) approved`, approved: outcome.modifiedCount });
  } catch (err) { next(err); }
};

// POST /api/results/reject  { resultIds: [], reason }
exports.reject = async (req, res, next) => {
  try {
    const { resultIds, reason } = req.body;
    if (!Array.isArray(resultIds) || !resultIds.length) {
      res.status(400);
      throw new Error('resultIds[] is required');
    }
    if (!reason || !reason.trim()) {
      res.status(400);
      throw new Error('A rejection reason is required');
    }

    const outcome = await Result.updateMany(
      { _id: { $in: resultIds }, status: 'submitted' },
      { status: 'rejected', rejectionReason: reason.trim() }
      );
      res.locals.auditMeta = { count: outcome.modifiedCount, reason };
    res.json({ message: `${outcome.modifiedCount} result(s) rejected`, rejected: outcome.modifiedCount });
  } catch (err) { next(err); }
};

// POST /api/results/publish  { resultIds: [] }
exports.publish = async (req, res, next) => {
  try {
    const { resultIds } = req.body;
    if (!Array.isArray(resultIds) || !resultIds.length) {
      res.status(400);
      throw new Error('resultIds[] is required');
    }

    const outcome = await Result.updateMany(
        { _id: { $in: resultIds }, status: 'approved' },
        { status: 'published', publishedAt: new Date() }
      );
      
      // Fire-and-forget notifications
      if (outcome.modifiedCount > 0) {
        const { notifyPublishedResults } = require('../utils/notifications');
        setImmediate(() => {
          notifyPublishedResults(resultIds).catch((err) =>
            console.error('[publish] notification error:', err.message)
          );
        });
      }
      
      res.locals.auditMeta = { count: outcome.modifiedCount };
      res.json({ message: `${outcome.modifiedCount} result(s) published`, published: outcome.modifiedCount });
  } catch (err) { next(err); }
};

// ─────────────── STUDENT: VIEW OWN PUBLISHED RESULTS ───────────────
// GET /api/results/my-results?session=&term=
// exports.myResults = async (req, res, next) => {
//   try {
//     const { session, term } = req.query;
//     if (!session || !term) {
//       res.status(400);
//       throw new Error('session and term are required');
//     }

//     const studentId = req.user._id;
//     const studentClassId = req.user.currentClass?._id;
//     if (!studentClassId) {
//       res.status(400);
//       throw new Error('You are not assigned to a class');
//     }

//     const myResults = await Result.find({
//       student: studentId, session, term, status: 'published',
//     })
//       .populate('subject', 'name code isCore')
//       .sort({ 'subject.name': 1 });

//     // Compute class ranking (by average) across published results
//     const classResults = await Result.find({
//       class: studentClassId, session, term, status: 'published',
//     }).select('student totalScore');

//     const byStudent = {};
//     for (const r of classResults) {
//       const id = r.student.toString();
//       if (!byStudent[id]) byStudent[id] = { total: 0, count: 0 };
//       byStudent[id].total += r.totalScore;
//       byStudent[id].count += 1;
//     }
//     const ranking = Object.entries(byStudent)
//       .map(([id, s]) => ({ id, avg: s.total / s.count }))
//       .sort((a, b) => b.avg - a.avg);

//     const position = ranking.findIndex((r) => r.id === studentId.toString()) + 1;

//     const totalScore = myResults.reduce((sum, r) => sum + r.totalScore, 0);
//     const average = myResults.length ? totalScore / myResults.length : 0;

//     res.json({
//       session, term,
//       results: myResults,
//       summary: {
//         totalSubjects: myResults.length,
//         totalScore,
//         average: Number(average.toFixed(2)),
//         position: position > 0 ? position : null,
//         classSize: ranking.length,
//       },
//     });
//   } catch (err) { next(err); }
// };


// exports.myResults = async (req, res, next) => {
//     try {
//       const { session, term } = req.query;
  
//       if (!session || !term) {
//         res.status(400);
//         throw new Error('session and term are required');
//       }
  
//       const studentId = req.user._id;
  
//       const myResults = await Result.find({
//         student: studentId,
//         session,
//         term,
//         status: 'published',
//       })
//         .populate('subject', 'name code isCore')
//         .sort({ 'subject.name': 1 });
  
//       // Compute class ranking using the historical class stored in the results
//       const resultClassId = myResults[0]?.class;
  
//       if (!resultClassId) {
//         return res.json({
//           session,
//           term,
//           results: [],
//           summary: {
//             totalSubjects: 0,
//             totalScore: 0,
//             average: 0,
//             position: null,
//             classSize: 0,
//           },
//         });
//       }
  
//       const classResults = await Result.find({
//         class: resultClassId,
//         session,
//         term,
//         status: 'published',
//       }).select('student totalScore');
  
//       const byStudent = {};
  
//       for (const r of classResults) {
//         const id = r.student.toString();
  
//         if (!byStudent[id]) {
//           byStudent[id] = { total: 0, count: 0 };
//         }
  
//         byStudent[id].total += r.totalScore;
//         byStudent[id].count += 1;
//       }
  
//       const ranking = Object.entries(byStudent)
//         .map(([id, s]) => ({
//           id,
//           avg: s.total / s.count,
//         }))
//         .sort((a, b) => b.avg - a.avg);
  
//       const position =
//         ranking.findIndex((r) => r.id === studentId.toString()) + 1;
  
//       const totalScore = myResults.reduce(
//         (sum, r) => sum + r.totalScore,
//         0
//       );
  
//       const average = myResults.length
//         ? totalScore / myResults.length
//         : 0;
  
//       res.json({
//         session,
//         term,
//         results: myResults,
//         summary: {
//           totalSubjects: myResults.length,
//           totalScore,
//           average: Number(average.toFixed(2)),
//           position: position > 0 ? position : null,
//           classSize: ranking.length,
//         },
//       });
//     } catch (err) {
//       next(err);
//     }
//   };
exports.myResults = async (req, res, next) => {
    try {
      const { session, term } = req.query;
  
      if (!session || !term) {
        res.status(400);
        throw new Error('session and term are required');
      }
  
      const studentId = req.user._id;
  
      const myResults = await Result.find({
        student: studentId,
        session,
        term,
        status: 'published',
      })
        .populate('subject', 'name code isCore')
        .sort({ 'subject.name': 1 });
  
      const resultClassId = myResults[0]?.class;
  
      if (!resultClassId) {
        return res.json({
          session,
          term,
          results: [],
          summary: {
            totalSubjects: 0,
            totalScore: 0,
            average: 0,
            position: null,
            classSize: 0,
          },
        });
      }
  
      const { computeResultSummary } = require('../utils/resultSummary');
  
      const summary = await computeResultSummary({
        studentId,
        classId: resultClassId,
        session,
        term,
      });
  
      res.json({
        session,
        term,
        results: myResults,
        summary,
      });
    } catch (err) {
      next(err);
    }
};
  

// GET /api/results/parent-view/:studentId?session=&term=
exports.parentViewResults = async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const { session, term } = req.query;
      if (!session || !term) {
        res.status(400);
        throw new Error('session and term are required');
      }
  
      const parent = await User.findById(req.user._id);
      const isLinked = parent.linkedStudents.some((s) => s.toString() === studentId);
      if (!isLinked) {
        res.status(403);
        throw new Error('You are not linked to this student');
      }
  
      const student = await User.findOne({ _id: studentId, role: 'student' })
        .populate('currentClass', 'name level');
      if (!student) { res.status(404); throw new Error('Student not found'); }
  
      const results = await Result.find({
        student: studentId, session, term, status: 'published',
      })
        .populate('subject', 'name code isCore')
        .sort({ 'subject.name': 1 });
  
      if (results.length === 0) {
        return res.json({
          student,
          session, term,
          results: [],
          summary: { totalSubjects: 0, totalScore: 0, average: 0, position: null, classSize: 0 },
        });
      }
  
      const resultClassId = results[0].class;
      const summary = await computeResultSummary({
        studentId, classId: resultClassId, session, term,
      });
  
      res.json({ student, session, term, results, summary });
    } catch (err) { next(err); }
  };