// server/utils/sessionSummary.js
const Result = require('../models/Result');

const TERMS = ['First Term', 'Second Term', 'Third Term'];
const gradeRemark = (grade) => ({
  A1: 'Excellent', B2: 'Very Good', B3: 'Good',
  C4: 'Credit', C5: 'Credit', C6: 'Credit',
  D7: 'Pass', E8: 'Pass', F9: 'Fail',
}[grade] || '');

// Compute per-term averages and session average for a student,
// with class position in each term and overall.
exports.computeSessionSummary = async ({ studentId, classId, session }) => {
  const sid = studentId.toString();

  // Fetch ALL published results for the class across all terms — one query
  const allResults = await Result.find({
    class: classId,
    session,
    status: 'published',
  })
    .select('student term totalScore')
    .lean();

  // Group: byStudentTerm[studentId][term] = { total, count }
  const byStudentTerm = {};
  for (const r of allResults) {
    const sidKey = r.student.toString();
    if (!byStudentTerm[sidKey]) byStudentTerm[sidKey] = {};
    if (!byStudentTerm[sidKey][r.term]) byStudentTerm[sidKey][r.term] = { total: 0, count: 0 };
    byStudentTerm[sidKey][r.term].total += r.totalScore;
    byStudentTerm[sidKey][r.term].count += 1;
  }

  // My per-term data
  const myTerms = byStudentTerm[sid] || {};
  const termRows = [];

  for (const term of TERMS) {
    const t = myTerms[term];
    if (!t) continue;

    // Compute term position by averaging scores across the class for this term
    const termAverages = Object.entries(byStudentTerm)
      .map(([id, termsMap]) => {
        const d = termsMap[term];
        return d ? { id, avg: d.total / d.count } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.avg - a.avg);

    const termPosition = termAverages.findIndex((r) => r.id === sid) + 1;

    termRows.push({
      term,
      totalScore: t.total,
      average: Number((t.total / t.count).toFixed(2)),
      subjectCount: t.count,
      position: termPosition > 0 ? termPosition : null,
      classSize: termAverages.length,
    });
  }

  // Session average = mean of term averages
  const sessionAverage =
    termRows.length > 0
      ? Number(
          (
            termRows.reduce((sum, t) => sum + t.average, 0) / termRows.length
          ).toFixed(2)
        )
      : 0;

  // Session position: rank by session average across the class
  const sessionAvgs = Object.entries(byStudentTerm)
    .map(([id, termsMap]) => {
      const perTermAvgs = Object.values(termsMap).map((d) => d.total / d.count);
      if (!perTermAvgs.length) return null;
      const avg = perTermAvgs.reduce((a, b) => a + b, 0) / perTermAvgs.length;
      return { id, avg };
    })
    .filter(Boolean)
    .sort((a, b) => b.avg - a.avg);

  const sessionPosition = sessionAvgs.findIndex((r) => r.id === sid) + 1;

  return {
    termRows,
    sessionAverage,
    sessionPosition: sessionPosition > 0 ? sessionPosition : null,
    sessionClassSize: sessionAvgs.length,
  };
};

// Results: array of all subject results for this student across all terms.
// sessionSummary: { termRows, sessionAverage, sessionPosition, sessionClassSize }
exports.buildCumulativeReportCard = ({
  student, results, sessionSummary, session, generatedAt,
}) => {
  const doc = new PDFDocument({ size: 'A4', margin: PAGE_MARGIN });

  // Header
  const logoPath = path.resolve(process.cwd(), schoolConfig.logoPath);
  if (fs.existsSync(logoPath)) {
    try {
      doc.image(logoPath, PAGE_MARGIN, PAGE_MARGIN, { width: 52, height: 52 });
    } catch { /* ignore broken logo */ }
  }

  doc
    .font('Helvetica-Bold').fontSize(16).fillColor('#1e3a5f')
    .text(schoolConfig.schoolName, PAGE_MARGIN + 60, PAGE_MARGIN, {
      width: CONTENT_WIDTH - 60, align: 'center',
    });
  doc.font('Helvetica').fontSize(9).fillColor('#555')
     .text(schoolConfig.schoolAddress, PAGE_MARGIN + 60, doc.y + 2, {
       width: CONTENT_WIDTH - 60, align: 'center',
     });
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#1e3a5f')
     .text('SESSION RESULT REPORT', PAGE_MARGIN + 60, doc.y + 6, {
       width: CONTENT_WIDTH - 60, align: 'center',
     });

  doc.moveDown(1);
  doc.moveTo(PAGE_MARGIN, doc.y).lineTo(PAGE_WIDTH - PAGE_MARGIN, doc.y)
     .strokeColor('#1e3a5f').lineWidth(1.5).stroke();
  doc.moveDown(0.6);

  // Student details
  const detailY = doc.y;
  const col1X = PAGE_MARGIN;
  const col2X = PAGE_MARGIN + CONTENT_WIDTH / 2;

  doc.font('Helvetica-Bold').fontSize(10).fillColor('#000')
     .text('Student:', col1X, detailY, { continued: true })
     .font('Helvetica').text(` ${student.fullName}`);
  doc.font('Helvetica-Bold').text('Admission No:', col1X, doc.y + 2, { continued: true })
     .font('Helvetica').text(` ${student.admissionNumber || '—'}`);
  doc.font('Helvetica-Bold').text('Class:', col1X, doc.y + 2, { continued: true })
     .font('Helvetica').text(` ${student.currentClass?.name || '—'}`);

  doc.font('Helvetica-Bold').text('Session:', col2X, detailY, { continued: true })
     .font('Helvetica').text(` ${session}`);
  doc.font('Helvetica-Bold').text('Session Position:', col2X, doc.y + 2, { continued: true })
     .font('Helvetica').text(
       ` ${sessionSummary.sessionPosition || '—'}` +
       `${sessionSummary.sessionClassSize ? ` of ${sessionSummary.sessionClassSize}` : ''}`
     );
  doc.font('Helvetica-Bold').text('Session Average:', col2X, doc.y + 2, { continued: true })
     .font('Helvetica').text(` ${sessionSummary.sessionAverage}%`);

  doc.moveDown(1);
  doc.moveTo(PAGE_MARGIN, doc.y).lineTo(PAGE_WIDTH - PAGE_MARGIN, doc.y)
     .strokeColor('#ccc').lineWidth(0.5).stroke();
  doc.moveDown(0.5);

  // Pivot: one row per subject, columns per term + session average
  const termsPresent = ['First Term', 'Second Term', 'Third Term'].filter((t) =>
    sessionSummary.termRows.some((r) => r.term === t)
  );

  // Group results by subject
  const subjectMap = new Map();
  for (const r of results) {
    const subId = r.subject?._id?.toString();
    if (!subId) continue;
    if (!subjectMap.has(subId)) {
      subjectMap.set(subId, { subject: r.subject, byTerm: {} });
    }
    subjectMap.get(subId).byTerm[r.term] = r;
  }

  const subjects = Array.from(subjectMap.values()).sort((a, b) =>
    (a.subject.name || '').localeCompare(b.subject.name || '')
  );

  // Column widths
  const subjW = 145;
  const termW = 55;
  const avgW = 55;
  const gradeW = 45;
  const remarkW = CONTENT_WIDTH - (subjW + termW * termsPresent.length + avgW + gradeW);

  const columns = [
    { key: 'subject', label: 'Subject', width: subjW, align: 'left' },
    ...termsPresent.map((t) => ({ key: t, label: t.replace(' Term', ''), width: termW, align: 'center' })),
    { key: 'avg', label: 'Session Avg', width: avgW, align: 'center' },
    { key: 'grade', label: 'Grade', width: gradeW, align: 'center' },
    { key: 'remark', label: 'Remark', width: remarkW, align: 'left' },
  ];

  const rowHeight = 20;
  let tableY = doc.y;

  const drawHeader = () => {
    let x = PAGE_MARGIN;
    for (const c of columns) {
      doc.rect(x, tableY, c.width, rowHeight)
         .fillAndStroke('#eef2f8', '#ccc');
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#000')
         .text(c.label, x + 4, tableY + 6, {
           width: c.width - 8, align: c.align,
         });
      x += c.width;
    }
    tableY += rowHeight;
  };

  const drawRow = (cells) => {
    let x = PAGE_MARGIN;
    for (const c of columns) {
      doc.rect(x, tableY, c.width, rowHeight)
         .strokeColor('#ccc').lineWidth(0.5).stroke();
      doc.font('Helvetica').fontSize(9).fillColor('#000')
         .text(String(cells[c.key] ?? '—'), x + 4, tableY + 6, {
           width: c.width - 8, align: c.align,
         });
      x += c.width;
    }
    tableY += rowHeight;
  };

  drawHeader();

  for (const entry of subjects) {
    const termCells = {};
    let sessionAvgSum = 0;
    let termsWithScore = 0;

    for (const t of termsPresent) {
      const r = entry.byTerm[t];
      if (r) {
        termCells[t] = r.totalScore;
        sessionAvgSum += r.totalScore;
        termsWithScore += 1;
      } else {
        termCells[t] = '—';
      }
    }

    const sessionAvg = termsWithScore > 0
      ? Number((sessionAvgSum / termsWithScore).toFixed(2))
      : 0;
    const grade = require('./gradeCalculator').calculateGrade(sessionAvg).grade;

    drawRow({
      subject: entry.subject.name,
      ...termCells,
      avg: sessionAvg ? sessionAvg.toFixed(1) : '—',
      grade,
      remark: gradeRemark(grade),
    });
  }

  // Term totals + averages
  tableY += 8;
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#1e3a5f')
     .text('Term Totals', PAGE_MARGIN, tableY, { width: CONTENT_WIDTH });

  for (const row of sessionSummary.termRows) {
    doc.font('Helvetica').fontSize(9).fillColor('#000')
       .text(
         `${row.term}: total ${row.totalScore}, average ${row.average}%, ` +
         `position ${row.position || '—'} of ${row.classSize}`,
         PAGE_MARGIN, doc.y + 2, { width: CONTENT_WIDTH }
       );
  }

  doc.moveDown(2);
  doc.font('Helvetica').fontSize(9).fillColor('#555')
     .text(
       'Form Master\'s Remark: _____________________________________________',
       PAGE_MARGIN, doc.y + 20, { width: CONTENT_WIDTH }
     );
  doc.moveDown(1.5);
  doc.text(
     `${schoolConfig.schoolShortName.toUpperCase()} — Generated ${generatedAt.toDateString()}`,
     PAGE_MARGIN, doc.y + 40, { width: CONTENT_WIDTH, align: 'center' }
  );

  return doc;
};