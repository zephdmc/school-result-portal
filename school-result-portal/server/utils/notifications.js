// server/utils/notifications.js
const Result = require('../models/Result');
const User = require('../models/User');
const { sendEmail } = require('./email');
const { sendSms, buildResultPublishedSms } = require('./sms');
const schoolConfig = require('../config/schoolConfig');

const firstName = (fullName) => (fullName || '').split(' ')[0] || '';

const sendBulkSms = async (phones, message) => {
  let sent = 0;
  let failed = 0;
  for (const phone of phones) {
    try {
      await sendSms({ to: phone, message });
      sent += 1;
    } catch (err) {
      failed += 1;
      console.error(`[notify] SMS fail ${phone}: ${err.message}`);
    }
  }
  return { sent, failed };
};

exports.notifyPublishedResults = async (resultIds) => {
  const results = await Result.find({
    _id: { $in: resultIds },
    status: 'published',
  })
    .populate('student', 'fullName email contactPhones notifyEmail notifySms')
    .populate('subject', 'name');

  // Group by student
  const byStudent = new Map();
  for (const r of results) {
    if (!r.student) continue;
    const sid = r.student._id.toString();
    if (!byStudent.has(sid)) {
      byStudent.set(sid, {
        student: r.student,
        session: r.session,
        term: r.term,
        subjects: [],
      });
    }
    if (r.subject?.name) byStudent.get(sid).subjects.push(r.subject.name);
  }

  let totals = { emails: 0, smsSent: 0, smsFailed: 0 };

  for (const entry of byStudent.values()) {
    const { student, session, term, subjects } = entry;
    const subjectLine = subjects.join(', ');
    const portalUrl = schoolConfig.portalDomain;
    const smsBody = buildResultPublishedSms({
      schoolShortName: schoolConfig.schoolShortName,
      portalDomain: portalUrl,
      term,
      session,
      studentFirstName: '',
    });

    // ── Student notifications ──
    if (student.notifyEmail !== false && student.email) {
      try {
        await sendEmail({
          to: student.email,
          subject: `Your ${term} results are ready — ${session}`,
          text:
            `Hello ${student.fullName},\n\n` +
            `Your results for ${term}, ${session} have been published.\n\n` +
            `Subjects: ${subjectLine}\n\n` +
            `Log in to view: ${portalUrl}`,
        });
        totals.emails += 1;
      } catch (err) {
        console.error(`[notify] student email failed: ${err.message}`);
      }
    }

    if (student.notifySms !== false && Array.isArray(student.contactPhones)) {
      const numbers = student.contactPhones.map((p) => p.number).filter(Boolean);
      const unique = [...new Set(numbers)];
      const outcome = await sendBulkSms(unique, smsBody);
      totals.smsSent += outcome.sent;
      totals.smsFailed += outcome.failed;
    }

    // ── Parent notifications ──
    const parents = await User.find({
      role: 'parent',
      linkedStudents: student._id,
    });

    for (const parent of parents) {
      if (parent.notifyEmail !== false && parent.email) {
        try {
          await sendEmail({
            to: parent.email,
            subject: `${student.fullName}'s ${term} results are ready`,
            text:
              `Hello ${parent.fullName},\n\n` +
              `${student.fullName}'s results for ${term}, ${session} have been published.\n\n` +
              `Subjects: ${subjectLine}\n\n` +
              `Log in to view: ${portalUrl}`,
          });
          totals.emails += 1;
        } catch (err) {
          console.error(`[notify] parent email failed: ${err.message}`);
        }
      }

      if (parent.notifySms !== false && Array.isArray(parent.contactPhones)) {
        const numbers = parent.contactPhones.map((p) => p.number).filter(Boolean);
        const unique = [...new Set(numbers)];
        const parentBody = buildResultPublishedSms({
          schoolShortName: schoolConfig.schoolShortName,
          portalDomain: portalUrl,
          term,
          session,
          studentFirstName: firstName(student.fullName),
        });
        const outcome = await sendBulkSms(unique, parentBody);
        totals.smsSent += outcome.sent;
        totals.smsFailed += outcome.failed;
      }
    }
  }

  console.log(
    `[notify] Publish complete: ${byStudent.size} student(s), ` +
      `${totals.emails} email(s), ${totals.smsSent} SMS sent, ${totals.smsFailed} failed.`
  );
};