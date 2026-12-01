// server/models/TeacherAssignment.js
const mongoose = require('mongoose');

const teacherAssignmentSchema = new mongoose.Schema(
  {
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    class:   { type: mongoose.Schema.Types.ObjectId, ref: 'Class',   required: true },
    session: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

// One teacher per (subject, class, session) — no co-teaching
teacherAssignmentSchema.index(
  { subject: 1, class: 1, session: 1 },
  { unique: true }
);

module.exports = mongoose.model('TeacherAssignment', teacherAssignmentSchema);