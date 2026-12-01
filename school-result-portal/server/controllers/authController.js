// server/controllers/authController.js
console.log('[authController] JWT_SECRET at module load:', !!process.env.JWT_SECRET, 'len=', (process.env.JWT_SECRET || '').length);
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendEmail } = require('../utils/email');
const schoolConfig = require('../config/schoolConfig');
// const signToken = (id) =>
//   jwt.sign({ id }, process.env.JWT_SECRET, {
//     expiresIn: process.env.JWT_EXPIRES_IN || '7d',
//   });
const signToken = (user) =>
  jwt.sign(
    { id: user._id, version: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

// Shape returned to frontend — keep this consistent across login/getMe
const serialiseUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  admissionNumber: user.admissionNumber || null,
  staffId: user.staffId || null,
  currentClass: user.currentClass || null,
  isActive: user.isActive,
});

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Email and password are required');
    }

    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .populate('currentClass', 'name level');

    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('Account is inactive. Contact the administrator.');
    }

    const token = signToken(user._id);

    res.json({
      token,
      user: serialiseUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  // protect already loaded and populated req.user
  res.json(serialiseUser(req.user));
};

// PATCH /api/auth/change-password
// { currentPassword, newPassword }
exports.changePassword = async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
  
      if (!currentPassword || !newPassword) {
        res.status(400);
        throw new Error('currentPassword and newPassword are required');
      }
      if (newPassword.length < 8) {
        res.status(400);
        throw new Error('New password must be at least 8 characters');
      }
      if (newPassword === currentPassword) {
        res.status(400);
        throw new Error('New password must be different from the current one');
      }
  
      const user = await User.findById(req.user._id).select('+password');
      if (!user) {
        res.status(404);
        throw new Error('User not found');
      }
  
      if (!(await user.matchPassword(currentPassword))) {
        res.status(401);
        throw new Error('Current password is incorrect');
      }
  
      user.password = newPassword; // pre('save') hashes it
      user.tokenVersion = (user.tokenVersion ?? 0) + 1;
      await user.save();
  
      // Issue a fresh token so the current session stays valid
      const newToken = signToken(user);
  
      res.json({
        message: 'Password changed successfully',
        token: newToken,
      });
    } catch (err) { next(err); }
};
  
// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
    const successMsg =
      'If an account with that email exists, a reset link has been sent.';
  
    try {
      const { email } = req.body;
      if (!email) { res.status(400); throw new Error('email is required'); }
  
      const user = await User.findOne({ email: email.toLowerCase() });
  
      // Always return the same message — never reveal account existence
      if (!user) return res.json({ message: successMsg });
  
      const rawToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  
      user.passwordResetToken = hashedToken;
      user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1h
      await user.save();
  
      const resetUrl = `${schoolConfig.portalDomain}/reset-password?token=${rawToken}`;
  
      try {
        await sendEmail({
          to: user.email,
          subject: `Reset your ${schoolConfig.schoolShortName} Portal password`,
          text:
            `Hello ${user.fullName},\n\n` +
            `You requested a password reset for your ${schoolConfig.schoolName} account.\n\n` +
            `Click this link to set a new password:\n${resetUrl}\n\n` +
            `This link expires in 1 hour. If you did not request this, ignore this email.`,
        });
      } catch (sendErr) {
        // Clear the token so a bad email config doesn't leave dangling state
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        await user.save();
        console.error('[forgot-password] send failed:', sendErr.message);
      }
  
      res.json({ message: successMsg });
    } catch (err) { next(err); }
  };

// POST /api/auth/reset-password
// { token, newPassword }
exports.resetPassword = async (req, res, next) => {
    try {
      const { token, newPassword } = req.body;
  
      if (!token || !newPassword) {
        res.status(400);
        throw new Error('token and newPassword are required');
      }
      if (newPassword.length < 8) {
        res.status(400);
        throw new Error('Password must be at least 8 characters');
      }
  
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  
      const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: new Date() },
      }).select('+passwordResetToken +passwordResetExpires');
  
      if (!user) {
        res.status(400);
        throw new Error('Invalid or expired reset link. Please request a new one.');
      }
  
      user.password = newPassword;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      user.tokenVersion = (user.tokenVersion ?? 0) + 1; // invalidate all sessions
      await user.save();
  
      res.json({ message: 'Password reset successful. You can now log in with your new password.' });
    } catch (err) { next(err); }
  };  