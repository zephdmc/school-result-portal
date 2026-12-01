// server/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
        fullName: { type: String, required: true, trim: true },
      // insert this field alongside `isActive` in userSchema
        tokenVersion: { type: Number, default: 0 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // excluded from queries unless .select('+password') is used
    },
    role: {
      type: String,
      enum: ['admin', 'teacher', 'student', 'parent'],
      required: true,
        },
    // Password reset flow
passwordResetToken:   { type: String, select: false },
passwordResetExpires: { type: Date,   select: false },
    // Student-only
    admissionNumber: { type: String, unique: true, sparse: true, trim: true },
    currentClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
    // Teacher-only
    staffId: { type: String, unique: true, sparse: true, trim: true },
        isActive: { type: Boolean, default: true },
        contactPhones: [
            {
              number: { type: String, required: true },        // E.164, e.g. +2348012345678
              label:  { type: String, default: 'primary' },    // 'primary' | 'spouse' | 'emergency'
              whatsapp: { type: Boolean, default: false },
            },
          ],
          notifyEmail: { type: Boolean, default: true },
          notifySms:   { type: Boolean, default: true },
    
        // Parent-only: which students this parent can view
linkedStudents: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ],
  },
  { timestamps: true }
);

// Hash password before save — only when modified
// Hash password before save — only when modified
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  });
// Instance method for login comparison
userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

// Defence-in-depth: never expose password even if selected by mistake
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);