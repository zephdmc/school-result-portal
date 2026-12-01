// server/models/Class.js
const mongoose = require('mongoose');

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      enum: ['JSS1', 'JSS2', 'JSS3', 'SSS1', 'SSS2', 'SSS3'],
    },
    level: {
      type: String,
      enum: ['JSS', 'SSS'],
      required: true,
    },
    section: { type: String, default: 'A' },
    nextClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Class', classSchema);