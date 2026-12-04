
const crypto = require('crypto');
const User = require('../models/User');
const Class = require('../models/Class');

const {
  buildUserImportTemplate,
  parseUserImportFile,
} = require('../utils/userImportExcel');

const VALID_ROLES = ['student', 'teacher', 'parent'];

const fail = (status, message) => {
  const error = new Error(message);
  error.status = status;
  throw error;
};

const normalise = (value) => String(value || '').trim();

const parseAdmissions = (value) =>
  normalise(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

// GET /api/users/bulk-import/template?role=student
exports.downloadUserTemplate = async (req, res, next) => {
  try {
    const role = normalise(req.query.role).toLowerCase();

    if (!VALID_ROLES.includes(role)) {
      return fail(400, 'Select student, teacher or parent.');
    }

    const buffer = await buildUserImportTemplate(role);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${role}-import-template.xlsx"`
    );

    res.end(Buffer.from(buffer));
  } catch (error) {
    next(error);
  }
};

// Shared validation for preview and commit
const validateRows = async (rows, role) => {
  const errorsByRow = new Map();
  const seenEmails = new Set();
  const seenAdmissions = new Set();
  const seenStaffIds = new Set();

  const emails = rows.map((r) => normalise(r.email).toLowerCase());

  const admissions = role === 'student'
    ? rows.map((r) => normalise(r.admissionNumber))
    : [];

  const staffIds = role === 'teacher'
    ? rows.map((r) => normalise(r.staffId))
    : [];

  const parentAdmissions = role === 'parent'
    ? rows.flatMap((r) => parseAdmissions(r.studentAdmissionNumbers))
    : [];

  const existingUsers = await User.find({
    $or: [
      { email: { $in: emails } },
      ...(admissions.length
        ? [{ admissionNumber: { $in: admissions } }]
        : []),
      ...(staffIds.length
        ? [{ staffId: { $in: staffIds } }]
        : []),
    ],
  }).select('email admissionNumber staffId');

  const existingEmails = new Set(existingUsers.map((u) => u.email.toLowerCase()));
  const existingAdmissions = new Set(
    existingUsers.map((u) => u.admissionNumber).filter(Boolean)
  );
  const existingStaffIds = new Set(
    existingUsers.map((u) => u.staffId).filter(Boolean)
  );

  const classes = role === 'student' ? await Class.find({}) : [];
  const classMap = new Map(
    classes.map((c) => [c.name.toLowerCase(), c])
  );

  const studentRecords = role === 'parent'
    ? await User.find({
        role: 'student',
        admissionNumber: { $in: parentAdmissions },
        isActive: true,
      }).select('_id admissionNumber')
    : [];

  const studentMap = new Map(
    studentRecords.map((s) => [s.admissionNumber, s])
  );

  const enriched = rows.map((row) => {
    const errors = [];

    const fullName = normalise(row.fullName);
    const email = normalise(row.email).toLowerCase();

    if (!fullName) errors.push('Full name is required');

    if (!email) {
      errors.push('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('Invalid email address');
    }

    if (email) {
      if (existingEmails.has(email)) {
        errors.push('Email already exists');
      } else if (seenEmails.has(email)) {
        errors.push('Duplicate email in spreadsheet');
      }
      seenEmails.add(email);
    }

    const data = { fullName, email };

    if (role === 'student') {
      const admissionNumber = normalise(row.admissionNumber);
      const className = normalise(row.className).toLowerCase();

      if (!admissionNumber) {
        errors.push('Admission number is required');
      } else {
        if (existingAdmissions.has(admissionNumber)) {
          errors.push('Admission number already exists');
        } else if (seenAdmissions.has(admissionNumber)) {
          errors.push('Duplicate admission number in spreadsheet');
        }
        seenAdmissions.add(admissionNumber);
      }

      const klass = classMap.get(className);

      if (!klass) {
        errors.push('Class does not exist. Check the class name.');
      }

      data.admissionNumber = admissionNumber;
      data.currentClass = klass?._id;
      data.className = klass?.name || normalise(row.className);
    }

    if (role === 'teacher') {
      const staffId = normalise(row.staffId);

      if (!staffId) {
        errors.push('Staff ID is required');
      } else {
        if (existingStaffIds.has(staffId)) {
          errors.push('Staff ID already exists');
        } else if (seenStaffIds.has(staffId)) {
          errors.push('Duplicate staff ID in spreadsheet');
        }
        seenStaffIds.add(staffId);
      }

      data.staffId = staffId;
    }

    if (role === 'parent') {
      const studentAdmissionNumbers = parseAdmissions(
        row.studentAdmissionNumbers
      );

      const linkedStudents = [];

      for (const admissionNumber of studentAdmissionNumbers) {
        const student = studentMap.get(admissionNumber);

        if (!student) {
          errors.push(`Student admission number not found: ${admissionNumber}`);
        } else {
          linkedStudents.push(student._id);
        }
      }

      data.studentAdmissionNumbers = studentAdmissionNumbers;
      data.linkedStudents = linkedStudents;
    }

    errorsByRow.set(row.rowNumber, errors);

    return {
      rowNumber: row.rowNumber,
      ...data,
      errors,
      valid: errors.length === 0,
    };
  });

  return enriched;
};

// POST /api/users/bulk-import/preview
exports.previewUserImport = async (req, res, next) => {
  try {
    const role = normalise(req.body.role).toLowerCase();

    if (!VALID_ROLES.includes(role)) {
      return fail(400, 'Select student, teacher or parent.');
    }

    if (!req.file) return fail(400, 'Please upload an Excel file.');

    const rows = await parseUserImportFile(req.file.buffer, role);

    if (!rows.length) return fail(400, 'No user records found.');

    const enriched = await validateRows(rows, role);

    const valid = enriched.filter((r) => r.valid).length;

    res.json({
      role,
      total: enriched.length,
      valid,
      invalid: enriched.length - valid,
      rows: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/users/bulk-import/commit
exports.commitUserImport = async (req, res, next) => {
  try {
    const role = normalise(req.body.role).toLowerCase();

    if (!VALID_ROLES.includes(role)) {
      return fail(400, 'Select student, teacher or parent.');
    }

    if (!req.file) return fail(400, 'Please upload the Excel file again.');

    const rows = await parseUserImportFile(req.file.buffer, role);

    if (!rows.length) return fail(400, 'No user records found.');

    // Always validate again at commit time.
    const validated = await validateRows(rows, role);

    let created = 0;
    const skipped = [];
    const credentials = [];

    for (const row of validated) {
      if (!row.valid) {
        skipped.push({
          row: row.rowNumber,
          fullName: row.fullName,
          reason: row.errors.join('; '),
        });
        continue;
      }

      // Generate a unique temporary password for each account.
      const temporaryPassword = crypto.randomBytes(12).toString('base64url');

      const userData = {
        fullName: row.fullName,
        email: row.email,
        password: temporaryPassword,
        role,
      };

      if (role === 'student') {
        userData.admissionNumber = row.admissionNumber;
        userData.currentClass = row.currentClass;
      }

      if (role === 'teacher') {
        userData.staffId = row.staffId;
      }

      if (role === 'parent') {
        userData.linkedStudents = row.linkedStudents;
      }

      try {
        await User.create(userData);

        created += 1;

        credentials.push({
          fullName: row.fullName,
          email: row.email,
          role,
          temporaryPassword,
        });
      } catch (error) {
        if (error.code === 11000) {
          skipped.push({
            row: row.rowNumber,
            fullName: row.fullName,
            reason: 'A duplicate email, admission number or staff ID was detected during import.',
          });
          continue;
        }

        throw error;
      }
    }

    res.locals.auditMeta = {
      role,
      created,
      skipped: skipped.length,
    };

    res.json({
      message: `${created} ${role} account(s) created. ${skipped.length} record(s) skipped.`,
      role,
      created,
      skippedCount: skipped.length,
      skipped,
      credentials,
    });
  } catch (error) {
    next(error);
  }
};
