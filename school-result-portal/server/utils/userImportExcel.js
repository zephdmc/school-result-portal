
const ExcelJS = require('exceljs');

const ROLE_COLUMNS = {
  student: [
    { header: 'Full Name', key: 'fullName', width: 30 },
    { header: 'Email', key: 'email', width: 32 },
    { header: 'Admission Number', key: 'admissionNumber', width: 24 },
    { header: 'Class', key: 'className', width: 16 },
  ],
  teacher: [
    { header: 'Full Name', key: 'fullName', width: 30 },
    { header: 'Email', key: 'email', width: 32 },
    { header: 'Staff ID', key: 'staffId', width: 22 },
  ],
  parent: [
    { header: 'Full Name', key: 'fullName', width: 30 },
    { header: 'Email', key: 'email', width: 32 },
    { header: 'Student Admission Numbers', key: 'studentAdmissionNumbers', width: 42 },
  ],
};

const buildUserImportTemplate = async (role) => {
  const columns = ROLE_COLUMNS[role];

  if (!columns) throw new Error('Invalid user role');

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Users');

  sheet.columns = columns;

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0A1B41' },
  };
  sheet.getRow(1).height = 25;

  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const instructions = workbook.addWorksheet('Instructions');
  instructions.addRows([
    ['BULK USER IMPORT'],
    ['Account type', role],
    ['Instructions'],
    ['Do not change the column headings.'],
    ['Do not leave Full Name or Email empty.'],
    ['Passwords are generated automatically during import.'],
    ...(role === 'student'
      ? [['Class must match an existing class: JSS1, JSS2, JSS3, SSS1, SSS2 or SSS3.']]
      : []),
    ...(role === 'parent'
      ? [['Use student admission numbers separated by commas to link multiple children.']]
      : []),
  ]);

  instructions.getColumn(1).width = 90;
  instructions.getColumn(2).width = 25;
  instructions.getRow(1).font = { bold: true, size: 14 };

  return workbook.xlsx.writeBuffer();
};

const parseUserImportFile = async (buffer, role) => {
  const columns = ROLE_COLUMNS[role];

  if (!columns) throw new Error('Invalid user role');

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const sheet = workbook.getWorksheet('Users') || workbook.worksheets[0];

  if (!sheet || sheet.rowCount < 2) {
    throw new Error('The spreadsheet contains no user records');
  }

  const headers = sheet.getRow(1).values
    .slice(1)
    .map((value) => String(value || '').trim().toLowerCase());

  const expected = columns.map((column) => column.header.toLowerCase());

  if (
    headers.length !== expected.length ||
    expected.some((header, index) => headers[index] !== header)
  ) {
    throw new Error(
      `Invalid spreadsheet columns. Download the ${role} template and use its original column headings.`
    );
  }

  const rows = [];

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const values = row.values.slice(1);

    if (values.every((value) => value === null || value === undefined || String(value).trim() === '')) {
      continue;
    }

    const record = {};

    columns.forEach((column, index) => {
      record[column.key] = String(values[index] ?? '').trim();
    });

    rows.push({
      rowNumber,
      ...record,
    });
  }

  return rows;
};

module.exports = {
  buildUserImportTemplate,
  parseUserImportFile,
};
