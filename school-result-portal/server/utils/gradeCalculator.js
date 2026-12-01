// server/utils/gradeCalculator.js
const WAEC_GRADES = [
    { min: 75, grade: 'A1', remark: 'Excellent' },
    { min: 70, grade: 'B2', remark: 'Very Good' },
    { min: 65, grade: 'B3', remark: 'Good' },
    { min: 60, grade: 'C4', remark: 'Credit' },
    { min: 55, grade: 'C5', remark: 'Credit' },
    { min: 50, grade: 'C6', remark: 'Credit' },
    { min: 45, grade: 'D7', remark: 'Pass' },
    { min: 40, grade: 'E8', remark: 'Pass' },
    { min: 0,  grade: 'F9', remark: 'Fail' },
  ];
  
  exports.calculateGrade = (totalScore) =>
    WAEC_GRADES.find((g) => totalScore >= g.min) || WAEC_GRADES.at(-1);
  
  exports.computeTotal = (caScore, examScore) =>
    Math.max(0, Math.min(caScore + examScore, 100));