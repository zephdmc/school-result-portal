// server/models/Result.js
const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    class:   { type: mongoose.Schema.Types.ObjectId, ref: 'Class',   required: true },
    session: { type: String, required: true, trim: true },
    term:    { type: String, required: true, trim: true },

    caScore:   { type: Number, min: 0, max: 30, required: true },
    examScore: { type: Number, min: 0, max: 70, required: true },
    totalScore:{ type: Number, min: 0, max: 100 },
    grade:     { type: String },

    status: {
      type: String,
      enum: ['draft', 'submitted', 'approved', 'published', 'rejected'],
      default: 'draft',
    },
    enteredBy:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedBy:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt:       { type: Date },
    publishedAt:      { type: Date },
    rejectionReason:  { type: String, trim: true },
  },
  { timestamps: true }
);

resultSchema.index(
  { student: 1, subject: 1, class: 1, session: 1, term: 1 },
  { unique: true }
);

module.exports = mongoose.model('Result', resultSchema);