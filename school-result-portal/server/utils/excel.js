// server/utils/excel.js
const ExcelJS = require('exceljs');

// Build a template workbook for bulk import.
// Pre-fills admissionNumber and fullName so teachers only fill score cells.
exports.buildImportTemplate = async ({ students, term, session, subject, klass }) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Results', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });

  // Header info rows (ignored by parser)
  ws.mergeCells('A1:E1');
  ws.getCell('A1').value = `${subject.name} — ${klass.name} — ${term} ${session}`;
  ws.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FF1E3A5F' } };
  ws.getCell('A1').alignment = { horizontal: 'center' };

  ws.mergeCells('A2:E2');
  ws.getCell('A2').value =
    'Fill CA (0–30) and Exam (0–70) only. Do not edit admission numbers. ' +
    'Rows with empty CA or Exam are skipped.';
  ws.getCell('A2').font = { italic: true, size: 10, color: { argb: 'FF6B7280' } };

  // Header row 3
  const headers = ['Admission Number', 'Student Name', 'CA (max 30)', 'Exam (max 70)', 'Notes'];
  headers.forEach((h, i) => {
    const cell = ws.getCell(3, i + 1);
    cell.value = h;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
  });

  ws.columns = [
    { width: 22 }, { width: 30 }, { width: 14 }, { width: 14 }, { width: 24 },
  ];

  // Student rows
  let rowIdx = 4;
  for (const s of students) {
    const row = ws.getRow(rowIdx);
    row.getCell(1).value = s.admissionNumber;
    row.getCell(1).numFmt = '@'; // text format
    row.getCell(2).value = s.fullName;
    row.getCell(2).font = { color: { argb: 'FF6B7280' } };
    row.getCell(5).value = '';
    rowIdx += 1;
  }

  return wb.xlsx.writeBuffer();
};

// Parse a bulk-import upload.
// Returns { rows: [{ rowNumber, admissionNumber, caScore, examScore, errors: [] }] }
exports.parseImportFile = async (buffer) => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const ws = wb.worksheets[0];
  if (!ws) throw new Error('Workbook has no worksheets');

  // Verify header row is row 3 and matches expected shape
  const headerCells = [];
  ws.getRow(3).eachCell({ includeEmpty: false }, (cell) => {
    headerCells.push(String(cell.value || '').trim().toLowerCase());
  });
  if (
    !headerCells[0]?.includes('admission') ||
    !headerCells[1]?.includes('student')
  ) {
    throw new Error(
      'File does not match the template. Please download the template and use it unchanged.'
    );
  }

  const rows = [];
  const MAX_ROWS = 500;

  ws.eachRow((row, rowNumber) => {
    if (rowNumber < 4) return; // skip header block
    if (rows.length >= MAX_ROWS) {
      throw new Error(`File exceeds ${MAX_ROWS} student rows`);
    }

    const admissionNumber = String(row.getCell(1).value || '').trim();
    if (!admissionNumber) return; // empty row

    const caRaw = row.getCell(3).value;
    const examRaw = row.getCell(4).value;

    const errors = [];
    const ca = caRaw === null || caRaw === undefined || caRaw === '' ? null : Number(caRaw);
    const exam = examRaw === null || examRaw === undefined || examRaw === '' ? null : Number(examRaw);

    if (ca !== null && (Number.isNaN(ca) || ca < 0 || ca > 30)) {
      errors.push('CA must be a number 0–30');
    }
    if (exam !== null && (Number.isNaN(exam) || exam < 0 || exam > 70)) {
      errors.push('Exam must be a number 0–70');
    }
    if (ca === null && exam === null) {
      // Both blank → teacher didn't fill — mark as "skipped"
      errors.push('No scores entered');
    } else if (ca === null || exam === null) {
      errors.push('Both CA and Exam are required');
    }

    rows.push({
      rowNumber,
      admissionNumber,
      caScore: ca,
      examScore: exam,
      errors,
    });
  });

  return rows;
};