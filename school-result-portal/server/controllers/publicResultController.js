
const User = require('../models/User');
const Result = require('../models/Result');
const { computeResultSummary } = require('../utils/resultSummary');
const { buildReportCard } = require('../utils/reportCardPdf');

const invalidDetails = () =>
  Object.assign(
    new Error('The details could not be verified, or no published result is available.'),
    { status: 401 }
  );

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const verifyStudent = async (admissionNumber, email) => {
  if (
    typeof admissionNumber !== 'string' ||
    typeof email !== 'string' ||
    !admissionNumber.trim() ||
    !email.trim()
  ) {
    throw invalidDetails();
  }

  const student = await User.findOne({
    role: 'student',
    isActive: true,
    admissionNumber: {
      $regex: `^${escapeRegex(admissionNumber.trim())}$`,
      $options: 'i',
    },
    email: email.trim().toLowerCase(),
  }).populate('currentClass', 'name level');

  if (!student) throw invalidDetails();

  return student;
};

const loadPublishedResult = async (student, session, term) => {
  const results = await Result.find({
    student: student._id,
    session,
    term,
    status: 'published',
  })
    .populate('subject', 'name code isCore')
    .populate('class', 'name level')
    .sort({ 'subject.name': 1 });

  if (!results.length) throw invalidDetails();

  const classId = results[0].class?._id || results[0].class;

  const summary = await computeResultSummary({
    studentId: student._id,
    classId,
    session,
    term,
  });

  return { results, summary };
};

const formatResult = ({ student, results, summary, session, term }) => ({
  student: {
    fullName: student.fullName,
    admissionNumber: student.admissionNumber,
    className: results[0].class?.name || student.currentClass?.name || '',
  },
  session,
  term,
  subjects: results.map((result) => ({
    subject: result.subject?.name || 'Subject',
    code: result.subject?.code || '',
    caScore: result.caScore,
    examScore: result.examScore,
    totalScore:
      result.totalScore ??
      Number(result.caScore || 0) + Number(result.examScore || 0),
    grade: result.grade || '',
  })),
  summary,
});

exports.checkPublicResult = async (req, res, next) => {
  try {
    const { admissionNumber, email, session, term } = req.body;

    const student = await verifyStudent(admissionNumber, email);

    // First request: return available published result periods.
    if (!session || !term) {
      const published = await Result.find({
        student: student._id,
        status: 'published',
      })
        .select('session term publishedAt createdAt')
        .sort({ publishedAt: -1, createdAt: -1 });

      if (!published.length) throw invalidDetails();

      const seen = new Set();
      const periods = [];

      for (const item of published) {
        const key = `${item.session}::${item.term}`;

        if (!seen.has(key)) {
          seen.add(key);
          periods.push({ session: item.session, term: item.term });
        }
      }

      const latest = periods[0];
      const data = await loadPublishedResult(
        student,
        latest.session,
        latest.term
      );

      return res.json({
        message: 'Published result retrieved successfully.',
        periods,
        result: formatResult({
          student,
          ...data,
          session: latest.session,
          term: latest.term,
        }),
      });
    }

    // Subsequent request: retrieve the selected published result.
    const data = await loadPublishedResult(student, session, term);

    return res.json({
      message: 'Published result retrieved successfully.',
      result: formatResult({
        student,
        ...data,
        session,
        term,
      }),
    });
  } catch (error) {
    next(error);
  }
};

exports.downloadPublicResult = async (req, res, next) => {
  try {
    const { admissionNumber, email, session, term } = req.body;

    const student = await verifyStudent(admissionNumber, email);

    if (
      typeof session !== 'string' ||
      !session.trim() ||
      typeof term !== 'string' ||
      !term.trim()
    ) {
      throw invalidDetails();
    }

    const { results, summary } = await loadPublishedResult(
      student,
      session,
      term
    );

    const safeAdmission = (student.admissionNumber || 'student')
      .replace(/[^a-zA-Z0-9-]/g, '_');

    const safeTerm = term.replace(/[^a-zA-Z0-9-]/g, '-');
    const safeSession = session.replace(/[^a-zA-Z0-9-]/g, '-');

    const filename =
      `report-card-${safeAdmission}-${safeTerm}-${safeSession}.pdf`;

    const doc = buildReportCard({
      student,
      results,
      summary,
      session,
      term,
      generatedAt: new Date(),
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    );

    doc.on('error', (error) => {
      console.error('[PUBLIC RESULT PDF]', error);
      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.destroy(error);
      }
    });

    doc.pipe(res);
    doc.end();
  } catch (error) {
    next(error);
  }
};
