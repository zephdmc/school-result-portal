// server/controllers/bulkImportController.js
const Result = require('../models/Result');
const User = require('../models/User');
const TeacherAssignment = require('../models/TeacherAssignment');
const { buildImportTemplate, parseImportFile } = require('../utils/excel');
const { calculateGrade, computeTotal } = require('../utils/gradeCalculator');

const authoriseAssignment = async (assignment, user) => {
  if (user.role === 'admin') return;
  if (user.role !== 'teacher' || assignment.teacher.toString() !== user._id.toString()) {
    const err = new Error('You are not assigned to this subject/class');
    err.status = 403;
    throw err;
  }
};

// GET /api/results/import-template?assignmentId=&term=
exports.downloadTemplate = async (req, res, next) => {
  try {
    const { assignmentId, term } = req.query;
    if (!assignmentId || !term) {
      res.status(400);
      throw new Error('assignmentId and term are required');
    }

    const assignment = await TeacherAssignment.findById(assignmentId)
      .populate('subject', 'name code')
      .populate('class', 'name level');
    if (!assignment) { res.status(404); throw new Error('Assignment not found'); }

    await authoriseAssignment(assignment, req.user);

    const students = await User.find({
      role: 'student',
      currentClass: assignment.class._id,
      isActive: true,
    })
      .select('fullName admissionNumber')
      .sort({ fullName: 1 });

    if (!students.length) {
      res.status(400);
      throw new Error('No active students in this class');
    }

    const buffer = await buildImportTemplate({
      students,
      term,
      session: assignment.session,
      subject: assignment.subject,
      klass: assignment.class,
    });

    const filename = `result-import-${assignment.class.name.replace(/\s/g, '-')}-${assignment.subject.code}-${term.replace(/\s/g, '-')}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.end(Buffer.from(buffer));
  } catch (err) {
    if (!res.headersSent) res.status(err.status || 500);
    next(err);
  }
};

// POST /api/results/import-preview  (multipart: file, assignmentId, term)
exports.previewImport = async (req, res, next) => {
  try {
    const { assignmentId, term } = req.body;
    if (!req.file) { res.status(400); throw new Error('No file uploaded'); }
    if (!assignmentId || !term) {
      res.status(400);
      throw new Error('assignmentId and term are required');
    }

    const assignment = await TeacherAssignment.findById(assignmentId);
    if (!assignment) { res.status(404); throw new Error('Assignment not found'); }
    await authoriseAssignment(assignment, req.user);

    const rows = await parseImportFile(req.file.buffer);

    // Match by admission number to students in the class
    const students = await User.find({
      role: 'student',
      currentClass: assignment.class,
      isActive: true,
    }).select('fullName admissionNumber');

    const studentByAdm = new Map(
      students.map((s) => [s.admissionNumber.trim(), s])
    );

    const enriched = rows.map((r) => {
      const student = studentByAdm.get(r.admissionNumber);
      const errors = [...r.errors];
      if (!student) errors.push('Admission number not found in this class');
      return { ...r, studentFullName: student?.fullName, studentId: student?._id, errors };
    });

    const valid = enriched.filter((r) => r.errors.length === 0).length;
    const invalid = enriched.length - valid;

    res.json({
      total: enriched.length,
      valid,
      invalid,
      rows: enriched,
      meta: { term, assignmentId, class: assignment.class, subject: assignment.subject },
    });
  } catch (err) {
    res.status(err.status || 500);
    next(err);
  }
};

// POST /api/results/import-commit  (multipart: file, assignmentId, term)
exports.commitImport = async (req, res, next) => {
  try {
    const { assignmentId, term } = req.body;
    if (!req.file) { res.status(400); throw new Error('No file uploaded'); }
    if (!assignmentId || !term) {
      res.status(400);
      throw new Error('assignmentId and term are required');
    }

    const assignment = await TeacherAssignment.findById(assignmentId);
    if (!assignment) { res.status(404); throw new Error('Assignment not found'); }
    await authoriseAssignment(assignment, req.user);

    const rows = await parseImportFile(req.file.buffer);

    const students = await User.find({
      role: 'student',
      currentClass: assignment.class,
      isActive: true,
    }).select('admissionNumber');

    const validAdm = new Set(
      students.map((s) => s.admissionNumber.trim())
    );

    let saved = 0;
    const skipped = [];

    for (const r of rows) {
      if (r.errors.length > 0) {
        skipped.push({ admissionNumber: r.admissionNumber, row: r.rowNumber, reason: r.errors.join('; ') });
        continue;
      }
      if (!validAdm.has(r.admissionNumber)) {
        skipped.push({ admissionNumber: r.admissionNumber, row: r.rowNumber, reason: 'Not in class' });
        continue;
      }

      const student = await User.findOne({
        role: 'student',
        admissionNumber: r.admissionNumber.trim(),
        currentClass: assignment.class,
      });
      if (!student) {
        skipped.push({ admissionNumber: r.admissionNumber, row: r.rowNumber, reason: 'Student not found' });
        continue;
      }

      // Reject editing results already submitted/approved/published
      const existing = await Result.findOne({
        student: student._id,
        subject: assignment.subject,
        class: assignment.class,
        session: assignment.session,
        term,
      });
      if (existing && !['draft', 'rejected'].includes(existing.status)) {
        skipped.push({
          admissionNumber: r.admissionNumber,
          row: r.rowNumber,
          reason: `Already ${existing.status} — cannot edit`,
        });
        continue;
      }

      const totalScore = computeTotal(r.caScore, r.examScore);
      const { grade } = calculateGrade(totalScore);

      await Result.findOneAndUpdate(
        {
          student: student._id,
          subject: assignment.subject,
          class: assignment.class,
          session: assignment.session,
          term,
        },
        {
          caScore: r.caScore,
          examScore: r.examScore,
          totalScore,
          grade,
          status: 'draft',
          enteredBy: req.user._id,
          rejectionReason: undefined,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      saved += 1;
    }

    res.json({
      message: `${saved} result(s) imported as draft, ${skipped.length} skipped.`,
      saved,
      skipped,
    });
  } catch (err) {
    res.status(err.status || 500);
    next(err);
  }
};