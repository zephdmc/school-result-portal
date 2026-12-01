// server/controllers/reportCardController.js
const archiverModule = require('archiver');
const { computeSessionSummary } = require('../utils/sessionSummary');
const { buildReportCard, buildCumulativeReportCard } = require('../utils/reportCardPdf');
const { ZipArchive } = require('archiver');
const User = require('../models/User');
const Result = require('../models/Result');
const Class = require('../models/Class');
const TeacherAssignment = require('../models/TeacherAssignment');
const { computeResultSummary } = require('../utils/resultSummary');

// Build a data bundle needed for one report card
const loadReportCardData = async ({ studentId, session, term }) => {
  const student = await User.findOne({ _id: studentId, role: 'student' })
    .populate('currentClass', 'name level');
  if (!student) throw Object.assign(new Error('Student not found'), { status: 404 });

  const results = await Result.find({
    student: studentId,
    session,
    term,
    status: 'published',
  })
    .populate('subject', 'name code isCore')
    .sort({ 'subject.name': 1 });

  if (results.length === 0) {
    throw Object.assign(
      new Error(`No published results for ${student.fullName} — ${term} ${session}`),
      { status: 404 }
    );
  }
  const loadCumulativeData = async ({ studentId, classId, session }) => {
    const student = await User.findById(studentId).populate('currentClass', 'name level');
    const results = await Result.find({
      student: studentId,
      class: classId,
      session,
      status: 'published',
    })
      .populate('subject', 'name code isCore')
      .sort({ 'subject.name': 1, term: 1 });
  
    if (!results.length) {
      throw Object.assign(
        new Error(`No published results for ${student.fullName} in ${session}`),
        { status: 404 }
      );
    }
  
    const sessionSummary = await computeSessionSummary({ studentId, classId, session });
    return { student, results, sessionSummary };
  };
  
  // Use the class stored on the result itself — historical, survives promotion
  const resultClassId = results[0].class;
  const summary = await computeResultSummary({
    studentId: student._id,
    classId: resultClassId,
    session,
    term,
  });

  return { student, results, summary };
};
exports.downloadReportCard = async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const { session, term, cumulative } = req.query;
      if (!session) { res.status(400); throw new Error('session required'); }
      const isCumulative = cumulative === '1' || cumulative === 'true';
      if (!isCumulative && !term) {
        res.status(400);
        throw new Error('term is required for single-term report');
      }
  
      const student = await User.findById(studentId);
      if (!student) { res.status(404); throw new Error('Student not found'); }
  
      // Authorisation
      if (req.user.role === 'student' && req.user._id.toString() !== studentId) {
        res.status(403); throw new Error('You can only download your own report card');
      }
      if (req.user.role === 'teacher') {
        const has = await TeacherAssignment.exists({
          teacher: req.user._id, class: student.currentClass, session,
        });
        if (!has) { res.status(403); throw new Error('You are not assigned to this student\'s class'); }
      }
      if (req.user.role === 'parent') {
        const parent = await User.findById(req.user._id);
        if (!parent.linkedStudents.some((s) => s.toString() === studentId)) {
          res.status(403); throw new Error('You are not linked to this student');
        }
      }
  
      let doc;
      let filename;
  
      if (isCumulative) {
        const publishedClassResult = await Result.findOne({
          student: studentId, session, status: 'published',
        }).select('class');
        if (!publishedClassResult) {
          res.status(404);
          throw new Error('No published results found for this session');
        }
        const classId = publishedClassResult.class;
        const data = await loadCumulativeData({ studentId, classId, session });
        filename = `session-report-${student.admissionNumber || student._id}-${session.replace(/\//g, '-')}.pdf`;
        doc = buildCumulativeReportCard({
          student: data.student,
          results: data.results,
          sessionSummary: data.sessionSummary,
          session,
          generatedAt: new Date(),
        });
      } else {
        const results = await Result.find({
          student: studentId, session, term, status: 'published',
        })
          .populate('subject', 'name code isCore')
          .sort({ 'subject.name': 1 });
  
        if (!results.length) {
          res.status(404);
          throw new Error(`No published results for ${term} ${session}`);
        }
  
        const resultClassId = results[0].class;
        const { computeResultSummary } = require('../utils/resultSummary');
        const summary = await computeResultSummary({
          studentId, classId: resultClassId, session, term,
        });
  
        filename = `report-card-${student.admissionNumber || student._id}-${term.replace(/\s+/g, '-')}-${session.replace(/\//g, '-')}.pdf`;
        doc = buildReportCard({
          student, results, summary, session, term, generatedAt: new Date(),
        });
      }
  
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.pipe(res);
      doc.end();
    } catch (err) {
      if (!res.headersSent) res.status(err.status || 500);
      next(err);
    }
  };
  
  // Batch — extended with cumulative support
  exports.downloadBatchZip = async (req, res, next) => {
    try {
      const { classId, session, term, cumulative } = req.query;
      if (!classId || !session) {
        res.status(400); throw new Error('classId and session are required');
      }
      const isCumulative = cumulative === '1' || cumulative === 'true';
      if (!isCumulative && !term) {
        res.status(400); throw new Error('term is required unless cumulative=1');
      }
  
      const klass = await Class.findById(classId);
      if (!klass) { res.status(404); throw new Error('Class not found'); }
  
      const studentsWithResults = await Result.find({
        class: classId, session,
        ...(isCumulative ? {} : { term }),
        status: 'published',
      }).distinct('student');
  
      if (!studentsWithResults.length) {
        res.status(404); throw new Error(`No published results for ${klass.name}`);
      }
  
      const label = isCumulative ? session.replace(/\//g, '-') : `${term.replace(/\s+/g, '-')}-${session.replace(/\//g, '-')}`;
      const filename = `class-report-cards-${klass.name}-${label}.zip`;
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  
      const archive = archiver('zip', { zlib: { level: 9 } });
      archive.on('error', (err) => {
        console.error('[batch-zip]', err);
        if (!res.headersSent) res.status(500).json({ message: 'ZIP failed' });
      });
      archive.pipe(res);
  
      for (const studentId of studentsWithResults) {
        try {
          let doc, safeName;
          if (isCumulative) {
            const data = await loadCumulativeData({ studentId, classId, session });
            doc = buildCumulativeReportCard({
              student: data.student,
              results: data.results,
              sessionSummary: data.sessionSummary,
              session,
              generatedAt: new Date(),
            });
            safeName = (data.student.admissionNumber || String(studentId)).replace(/[^a-zA-Z0-9-]/g, '_');
          } else {
            const results = await Result.find({
              student: studentId, session, term, status: 'published',
            })
              .populate('subject', 'name code isCore')
              .sort({ 'subject.name': 1 });
  
            if (!results.length) continue;
            const student = await User.findById(studentId).populate('currentClass', 'name level');
            const { computeResultSummary } = require('../utils/resultSummary');
            const summary = await computeResultSummary({
              studentId, classId: results[0].class, session, term,
            });
            doc = buildReportCard({
              student, results, summary, session, term, generatedAt: new Date(),
            });
            safeName = (student.admissionNumber || String(studentId)).replace(/[^a-zA-Z0-9-]/g, '_');
          }
  
          const chunks = [];
          await new Promise((resolve, reject) => {
            doc.on('data', (c) => chunks.push(c));
            doc.on('end', resolve);
            doc.on('error', reject);
            doc.end();
          });
          archive.append(Buffer.concat(chunks), { name: `${safeName}.pdf` });
        } catch (err) {
          console.error(`[batch-zip] skip ${studentId}:`, err.message);
        }
      }
      await archive.finalize();
    } catch (err) {
      if (!res.headersSent) res.status(err.status || 500);
      next(err);
    }
  };
// GET /api/results/report-card/:studentId?session=&term=

exports.downloadReportCard = async (req, res, next) => {
    let stage = 'initializing';
  
    try {
      console.log('\n========== REPORT CARD REQUEST ==========');
      console.log('Student ID:', req.params.studentId);
      console.log('Session:', req.query.session);
      console.log('Term:', req.query.term);
      console.log('User:', req.user?._id);
      console.log('Role:', req.user?.role);
  
      stage = 'reading request parameters';
  
      const { studentId } = req.params;
      const { session, term } = req.query;
  
      if (!session || !term) {
        const err = new Error('session and term are required');
        err.status = 400;
        throw err;
      }
  
      stage = 'finding student';
  
      const student = await User.findById(studentId);
  
      if (!student) {
        const err = new Error('Student not found');
        err.status = 404;
        throw err;
      }
  
      console.log('Student found:', student.fullName);
  
      stage = 'checking authorization';
  
      // Student authorization
      if (
        req.user.role === 'student' &&
        req.user._id.toString() !== studentId
      ) {
        const err = new Error('You can only download your own report card');
        err.status = 403;
        throw err;
      }
  
      // Teacher authorization
      if (req.user.role === 'teacher') {
        const hasAssignment = await TeacherAssignment.exists({
          teacher: req.user._id,
          class: student.currentClass,
          session,
        });
  
        if (!hasAssignment) {
          const err = new Error(
            "You are not assigned to this student's class"
          );
          err.status = 403;
          throw err;
        }
      }
  // after the `if (req.user.role === 'teacher') { ... }` block
if (req.user.role === 'parent') {
    const parent = await User.findById(req.user._id);
    const isLinked = parent.linkedStudents.some((s) => s.toString() === studentId);
    if (!isLinked) {
      res.status(403);
      throw new Error('You are not linked to this student');
    }
  }
      stage = 'loading report card data';
  
      const { results, summary } = await loadReportCardData({
        studentId,
        session,
        term,
      });
  
      console.log('Results loaded:', results.length);
      console.log('Summary:', summary);
  
      stage = 'creating PDF filename';
  
      const filename =
        `report-card-${student.admissionNumber || student._id}-` +
        `${term.replace(/\s+/g, '-')}-` +
        `${session.replace(/\//g, '-')}.pdf`;
  
      stage = 'setting PDF headers';
  
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"`
      );
  
      stage = 'building report card PDF';
  
      const doc = buildReportCard({
        student,
        results,
        summary,
        session,
        term,
        generatedAt: new Date(),
      });
  
      stage = 'streaming PDF';
  
      doc.on('error', (pdfError) => {
        console.error('[REPORT CARD PDF STREAM ERROR]', pdfError);
      });
  
      doc.pipe(res);
      doc.end();
  
      console.log('Report card generated successfully');
      console.log('====================================\n');
  
    } catch (err) {
      console.error('\n========== REPORT CARD FAILURE ==========');
      console.error('Failed stage:', stage);
      console.error('Error name:', err.name);
      console.error('Error message:', err.message);
      console.error('Error code:', err.code);
      console.error('Full error:', err);
      console.error('Stack trace:', err.stack);
      console.error('======================================\n');
  
      if (!res.headersSent) {
        return res.status(err.status || 500).json({
          message: 'Report card generation failed',
          stage,
          error: err.message,
        });
      }
  
      res.destroy(err);
    }
  };
// exports.downloadReportCard = async (req, res, next) => {
//   try {
//     const { studentId } = req.params;
//     const { session, term } = req.query;
//     if (!session || !term) {
//       res.status(400);
//       throw new Error('session and term are required');
//     }

//     const student = await User.findById(studentId);
//     if (!student) {
//       res.status(404);
//       throw new Error('Student not found');
//     }

//     // Authorisation
//     if (req.user.role === 'student' && req.user._id.toString() !== studentId) {
//       res.status(403);
//       throw new Error('You can only download your own report card');
//     }
//     if (req.user.role === 'teacher') {
//       // Teacher must have at least one assignment for this student's class & session
//       const hasAssignment = await TeacherAssignment.exists({
//         teacher: req.user._id,
//         class: student.currentClass,
//         session,
//       });
//       if (!hasAssignment) {
//         res.status(403);
//         throw new Error('You are not assigned to this student\'s class');
//       }
//     }

//     const { results, summary } = await loadReportCardData({
//       studentId, session, term,
//     });

//     const filename = `report-card-${student.admissionNumber || student._id}-${term.replace(/\s+/g, '-')}-${session.replace(/\//g, '-')}.pdf`;

//     res.setHeader('Content-Type', 'application/pdf');
//     res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

//     const doc = buildReportCard({
//       student,
//       results,
//       summary,
//       session,
//       term,
//       generatedAt: new Date(),
//     });
//     doc.pipe(res);
//     doc.end();
//   } catch (err) {
//     console.error('[REPORT CARD ERROR]', err);
//     console.error('[REPORT CARD STACK]', err.stack);
//     if (!res.headersSent) {
//       res.status(err.status || 500);
//       return next(err);
//     }
//     res.destroy();
//   }
// };

// GET /api/results/report-cards-batch?classId=&session=&term=
// Streams a ZIP of report cards for the whole class.
exports.downloadBatchZip = async (req, res, next) => {
    try {
        const { classId, session, term } = req.query;
        if (!classId || !session || !term) {
            res.status(400);
            throw new Error('classId, session, term are required');
        }

        const klass = await Class.findById(classId);
        if (!klass) {
            res.status(404);
            throw new Error('Class not found');
        }

        // Find students via published results — works even after promotion
        const studentsWithResults = await Result.find({
            class: classId, session, term, status: 'published',
        }).distinct('student');

        if (studentsWithResults.length === 0) {
            res.status(404);
            throw new Error(`No published results for ${klass.name} — ${term} ${session}`);
        }

        const filename = `class-report-cards-${klass.name}-${term.replace(/\s+/g, '-')}-${session.replace(/\//g, '-')}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        const archive = new ZipArchive({
            zlib: { level: 9 }
        });
        console.log('[BATCH ZIP] Archiver initialized:', typeof archive);
console.log('[BATCH ZIP] Students found:', studentsWithResults.length);
console.log('[BATCH ZIP] Class:', klass.name);
console.log('[BATCH ZIP] Session:', session);
console.log('[BATCH ZIP] Term:', term);
        archive.on('error', (err) => {
            console.error('[batch-zip] archive error:', err);
            if (!res.headersSent) res.status(500).json({ message: 'ZIP generation failed' });
        });
        archive.pipe(res);

        for (const studentId of studentsWithResults) {
            try {
                const { student, results, summary } = await loadReportCardData({
                    studentId, session, term,
                });

                const doc = buildReportCard({
                    student, results, summary, session, term,
                    generatedAt: new Date(),
                });

                const chunks = [];
                await new Promise((resolve, reject) => {
                    doc.on('data', (c) => chunks.push(c));
                    doc.on('end', resolve);
                    doc.on('error', reject);
                    doc.end();
                });

                const safeName = (student.admissionNumber || student._id.toString())
                    .replace(/[^a-zA-Z0-9-]/g, '_');
                archive.append(Buffer.concat(chunks), { name: `${safeName}-${student.fullName.replace(/\s+/g, '_')}.pdf` });
            } catch (err) {
                console.error(`[batch-zip] skipping ${studentId}:`, err.message);
            }
        }

        await archive.finalize();
    } catch (err) {
        console.error('\n========== BATCH REPORT CARD ERROR ==========');
        console.error('Error name:', err.name);
        console.error('Error message:', err.message);
        console.error('Error code:', err.code);
        console.error('Full error:', err);
        console.error('Stack trace:', err.stack);
        console.error('=============================================\n');
  
        if (!res.headersSent) {
            return res.status(err.status || 500).json({
                message: 'Batch report card generation failed',
                error: err.message,
            });
        }
  
        res.destroy(err);
    }
}