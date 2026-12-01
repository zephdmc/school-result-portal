// // server/utils/resultSummary.js
// const Result = require('../models/Result');

// // Compute { totalSubjects, totalScore, average, position, classSize } for a student
// exports.computeResultSummary = async ({ studentId, classId, session, term }) => {
//   const classResults = await Result.find({
//     class: classId, session, term, status: 'published',
//   }).select('student totalScore');

//   const byStudent = {};
//   for (const r of classResults) {
//     const id = r.student.toString();
//     if (!byStudent[id]) byStudent[id] = { total: 0, count: 0 };
//     byStudent[id].total += r.totalScore;
//     byStudent[id].count += 1;
//   }

//   const my = byStudent[studentId.toString()];
//   if (!my) {
//     return {
//       totalSubjects: 0, totalScore: 0, average: 0,
//       position: null, classSize: 0,
//     };
//   }

//   const ranking = Object.entries(byStudent)
//     .map(([id, s]) => ({ id, avg: s.total / s.count }))
//     .sort((a, b) => b.avg - a.avg);

//   const position = ranking.findIndex((r) => r.id === studentId.toString()) + 1;
//   const average = my.total / my.count;

//   return {
//     totalSubjects: my.count,
//     totalScore: my.total,
//     average: Number(average.toFixed(2)),
//     position: position > 0 ? position : null,
//     classSize: ranking.length,
//   };
// };

const Result = require('../models/Result');

// Compute:
// { totalSubjects, totalScore, average, position, classSize }
exports.computeResultSummary = async ({
  studentId,
  classId,
  session,
  term,
}) => {
  // Validate required inputs
  if (!studentId || !classId || !session || !term) {
    return {
      totalSubjects: 0,
      totalScore: 0,
      average: 0,
      position: null,
      classSize: 0,
    };
  }

  const classResults = await Result.find({
    class: classId,
    session,
    term,
    status: 'published',
  }).select('student totalScore');

  if (!classResults.length) {
    return {
      totalSubjects: 0,
      totalScore: 0,
      average: 0,
      position: null,
      classSize: 0,
    };
  }

  const byStudent = {};

  for (const result of classResults) {
    if (!result.student) continue;

    const studentIdString = result.student.toString();

    if (!byStudent[studentIdString]) {
      byStudent[studentIdString] = {
        total: 0,
        count: 0,
      };
    }

    byStudent[studentIdString].total += Number(result.totalScore || 0);
    byStudent[studentIdString].count += 1;
  }

  const targetStudentId = studentId.toString();
  const my = byStudent[targetStudentId];

  if (!my || my.count === 0) {
    return {
      totalSubjects: 0,
      totalScore: 0,
      average: 0,
      position: null,
      classSize: Object.keys(byStudent).length,
    };
  }

  const ranking = Object.entries(byStudent)
    .filter(([, student]) => student.count > 0)
    .map(([id, student]) => ({
      id,
      average: student.total / student.count,
    }))
    .sort((a, b) => b.average - a.average);

  const position =
    ranking.findIndex((student) => student.id === targetStudentId) + 1;

  const average = my.total / my.count;

  return {
    totalSubjects: my.count,
    totalScore: my.total,
    average: Number(average.toFixed(2)),
    position: position > 0 ? position : null,
    classSize: ranking.length,
  };
};