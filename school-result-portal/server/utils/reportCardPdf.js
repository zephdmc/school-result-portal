// server/utils/reportCardPdf.js
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const schoolConfig = require('../config/schoolConfig');

const PAGE_MARGIN = 40;
const PAGE_WIDTH = 595.28; // A4
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;

const gradeRemark = (grade) => ({
  A1: 'Excellent', B2: 'Very Good', B3: 'Good',
  C4: 'Credit',    C5: 'Credit',    C6: 'Credit',
  D7: 'Pass',      E8: 'Pass',      F9: 'Fail',
}[grade] || '');

// Generate a PDF stream for one student's report card.
// Usage: const doc = buildReportCard({ student, results, summary, session, term, generatedAt });
//        res.pipe(doc); doc.end();
exports.buildReportCard = ({
  student, results, summary, session, term, generatedAt,
}) => {
  const doc = new PDFDocument({ size: 'A4', margin: PAGE_MARGIN });

  // ── Header ──
// School logo (optional)
const configuredLogoPath = schoolConfig.logoPath;

if (configuredLogoPath && typeof configuredLogoPath === 'string') {
  const logoPath = path.isAbsolute(configuredLogoPath)
    ? configuredLogoPath
    : path.resolve(process.cwd(), configuredLogoPath);

  if (fs.existsSync(logoPath)) {
    try {
      doc.image(logoPath, PAGE_MARGIN, PAGE_MARGIN, {
        width: 52,
        height: 52,
      });
    } catch (error) {
      console.warn('[REPORT CARD] Unable to load school logo:', error.message);
    }
  }
}
  doc
    .font('Helvetica-Bold').fontSize(16).fillColor('#1e3a5f')
    .text(schoolConfig.schoolName, PAGE_MARGIN + 60, PAGE_MARGIN, {
      width: CONTENT_WIDTH - 60, align: 'center',
    });
  doc
    .font('Helvetica').fontSize(9).fillColor('#555')
    .text(schoolConfig.schoolAddress, PAGE_MARGIN + 60, doc.y + 2, {
      width: CONTENT_WIDTH - 60, align: 'center',
    });
  doc
    .font('Helvetica-Bold').fontSize(11).fillColor('#1e3a5f')
    .text('STUDENT RESULT REPORT', PAGE_MARGIN + 60, doc.y + 6, {
      width: CONTENT_WIDTH - 60, align: 'center',
    });

  doc.moveDown(1);
  doc.moveTo(PAGE_MARGIN, doc.y).lineTo(PAGE_WIDTH - PAGE_MARGIN, doc.y)
     .strokeColor('#1e3a5f').lineWidth(1.5).stroke();
  doc.moveDown(0.6);

  // ── Student details ──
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
  doc.font('Helvetica-Bold').text('Term:', col2X, doc.y + 2, { continued: true })
     .font('Helvetica').text(` ${term}`);
  doc.font('Helvetica-Bold').text('Position:', col2X, doc.y + 2, { continued: true })
     .font('Helvetica').text(
       ` ${summary.position || '—'}${summary.classSize ? ` of ${summary.classSize}` : ''}`
     );

  doc.moveDown(1);
  doc.moveTo(PAGE_MARGIN, doc.y).lineTo(PAGE_WIDTH - PAGE_MARGIN, doc.y)
     .strokeColor('#ccc').lineWidth(0.5).stroke();
  doc.moveDown(0.5);

  // ── Results table ──
  const colWidths = { subject: 175, ca: 48, exam: 48, total: 48, grade: 50, remark: 106 };
  const rowHeight = 20;
  let tableY = doc.y;

  const drawRow = (cells, bold = false, fill = null) => {
    if (fill) doc.rect(PAGE_MARGIN, tableY, CONTENT_WIDTH, rowHeight).fill(fill);
    let x = PAGE_MARGIN;
    const font = bold ? 'Helvetica-Bold' : 'Helvetica';
    for (const [key, text] of Object.entries(cells)) {
      const w = colWidths[key];
      const align = ['ca', 'exam', 'total', 'grade'].includes(key) ? 'center' : 'left';
      doc.rect(x, tableY, w, rowHeight).strokeColor('#ccc').lineWidth(0.5).stroke();
      doc.font(font).fontSize(9).fillColor('#000')
         .text(String(text ?? ''), x + 4, tableY + 6, {
           width: w - 8, align,
         });
      x += w;
    }
    tableY += rowHeight;
  };

  drawRow(
    { subject: 'Subject', ca: 'CA (30)', exam: 'Exam (70)', total: 'Total', grade: 'Grade', remark: 'Remark' },
    true,
    '#eef2f8'
  );

  for (const r of results) {
    drawRow({
      subject: r.subject?.name || '—',
      ca: r.caScore,
      exam: r.examScore,
      total: r.totalScore,
      grade: r.grade,
      remark: gradeRemark(r.grade),
    });
  }

  // ── Summary line ──
  doc.moveDown(1);
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#1e3a5f')
     .text(
       `Subjects: ${summary.totalSubjects}    Total Score: ${summary.totalScore}    ` +
       `Average: ${summary.average}%`,
       PAGE_MARGIN, tableY + 10, { width: CONTENT_WIDTH }
     );

  // ── Remarks ──
  doc.moveDown(2);
  doc.font('Helvetica').fontSize(9).fillColor('#555')
     .text(
       'Form Master\'s Remark: _____________________________________________',
       PAGE_MARGIN, doc.y + 20, { width: CONTENT_WIDTH }
     );
  doc.moveDown(1.5);
  const schoolShortName = (
    schoolConfig.schoolShortName ||
    schoolConfig.schoolName ||
    'SCHOOL'
  ).toUpperCase();
  
  const generatedDate = generatedAt
    ? generatedAt.toDateString()
    : new Date().toDateString();
  
  doc.text(
    `${schoolShortName} — Generated ${generatedDate}`,
    PAGE_MARGIN,
    doc.y + 40,
    {
      width: CONTENT_WIDTH,
      align: 'center',
    }
  );

  return doc;
};