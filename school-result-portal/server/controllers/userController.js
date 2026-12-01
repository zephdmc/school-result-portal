// server/controllers/userController.js
const User = require('../models/User');
const Class = require('../models/Class');

const VALID_ROLES = ['admin', 'teacher', 'student', 'parent'];
// POST /api/users  (admin only)
exports.registerUser = async (req, res, next) => {
    try {
      const {
        fullName, email, password, role,
        admissionNumber, staffId, currentClass,
        linkedStudents,
      } = req.body;
  
      if (!VALID_ROLES.includes(role)) {
        res.status(400);
        throw new Error(`Role must be one of: ${VALID_ROLES.join(', ')}`);
      }
      if (!fullName || !email || !password) {
        res.status(400);
        throw new Error('fullName, email, and password are required');
      }
      if (password.length < 6) {
        res.status(400);
        throw new Error('Password must be at least 6 characters');
      }
  
      if (role === 'student') {
        if (!admissionNumber) { res.status(400); throw new Error('admissionNumber is required for students'); }
        if (!currentClass)    { res.status(400); throw new Error('currentClass is required for students'); }
        const exists = await Class.findById(currentClass);
        if (!exists)          { res.status(400); throw new Error('currentClass does not reference a valid class'); }
      }
      if (role === 'teacher' && !staffId) {
        res.status(400); throw new Error('staffId is required for teachers');
      }
  
      let linked = [];
      if (role === 'parent' && Array.isArray(linkedStudents) && linkedStudents.length) {
        const students = await User.find({
          _id: { $in: linkedStudents }, role: 'student',
        }).select('_id');
        linked = students.map((s) => s._id);
      }
  
      const emailTaken = await User.findOne({ email: email.toLowerCase() });
      if (emailTaken) { res.status(409); throw new Error('A user with this email already exists'); }
  
      const user = await User.create({
        fullName,
        email: email.toLowerCase(),
        password,
        role,
        admissionNumber: role === 'student' ? admissionNumber : undefined,
        currentClass: role === 'student' ? currentClass : undefined,
        staffId: role === 'teacher' ? staffId : undefined,
        linkedStudents: role === 'parent' ? linked : undefined,
      });
  
      const populated = await User.findById(user._id).populate('currentClass', 'name level');
  
      res.status(201).json({
        message: `${role} registered successfully`,
        user: {
          id: populated._id,
          fullName: populated.fullName,
          email: populated.email,
          role: populated.role,
          admissionNumber: populated.admissionNumber || null,
          staffId: populated.staffId || null,
          currentClass: populated.currentClass || null,
          linkedStudents: populated.linkedStudents || [],
          isActive: populated.isActive,
        },
      });
    } catch (err) {
      if (err.code === 11000) {
        res.status(409);
        const field = Object.keys(err.keyValue)[0];
        return next(new Error(`${field} '${err.keyValue[field]}' already exists`));
      }
      next(err);
    }
  };

// GET /api/users?role=teacher  (admin only)
exports.listUsers = async (req, res, next) => {
    try {
      const { role, search, page = 1, limit = 20 } = req.query;
  
      const filter = {};
      if (role) {
        if (!VALID_ROLES.includes(role)) {
          res.status(400);
          throw new Error(`Invalid role filter: ${role}`);
        }
        filter.role = role;
      }
  
      if (search && search.trim()) {
        const re = new RegExp(search.trim(), 'i');
        filter.$or = [
          { fullName: re },
          { email: re },
          { admissionNumber: re },
          { staffId: re },
        ];
      }
  
      const pageNum = Math.max(1, Number(page));
      const limitNum = Math.min(100, Math.max(1, Number(limit)));
      const skip = (pageNum - 1) * limitNum;
  
      const [users, total] = await Promise.all([
        User.find(filter)
          .populate('currentClass', 'name level')
          .sort({ role: 1, fullName: 1 })
          .skip(skip)
          .limit(limitNum),
        User.countDocuments(filter),
      ]);
  
      res.json({
        count: users.length,
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
        users,
      });
    } catch (err) { next(err); }
};
  
// PATCH /api/users/:id/toggle-active  (admin only)
exports.toggleActive = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate(
      'currentClass',
      'name level'
    );
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (user._id.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot deactivate your own account');
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      message: `${user.fullName} is now ${user.isActive ? 'active' : 'inactive'}`,
      user,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/:id/reset-password
// { newPassword }
exports.adminResetPassword = async (req, res, next) => {
    try {
      const { newPassword } = req.body;
  
      if (!newPassword || newPassword.length < 8) {
        res.status(400);
        throw new Error('newPassword must be at least 8 characters');
      }
  
      const user = await User.findById(req.params.id);
      if (!user) {
        res.status(404);
        throw new Error('User not found');
      }
  
      // Admin cannot reset another admin's password — protects against privilege abuse
      if (user.role === 'admin' && user._id.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Admins cannot reset another admin\'s password');
      }
  
      user.password = newPassword;
      user.tokenVersion = (user.tokenVersion ?? 0) + 1;
      await user.save();
  
      res.json({
        message: `${user.fullName}'s password has been reset. Their active sessions are now invalid.`,
      });
    } catch (err) { next(err); }
};
  
// PUT /api/users/:id/linked-students  (admin)
// { studentIds: [] }
exports.setLinkedStudents = async (req, res, next) => {
    try {
      const { studentIds } = req.body;
      if (!Array.isArray(studentIds)) {
        res.status(400);
        throw new Error('studentIds must be an array');
      }
  
      const parent = await User.findById(req.params.id);
      if (!parent) { res.status(404); throw new Error('User not found'); }
      if (parent.role !== 'parent') {
        res.status(400);
        throw new Error('linkedStudents only apply to parent accounts');
      }
  
      const validStudents = await User.find({
        _id: { $in: studentIds }, role: 'student',
      }).select('_id');
  
      parent.linkedStudents = validStudents.map((s) => s._id);
      await parent.save();
      res.locals.auditMeta = { linkedCount: parent.linkedStudents.length };
      res.json({
        message: `${parent.fullName} now linked to ${parent.linkedStudents.length} student(s)`,
        linkedStudents: parent.linkedStudents,
      });
    } catch (err) { next(err); }
  };
  
  // GET /api/users/my-children  (parent)
  exports.myChildren = async (req, res, next) => {
    try {
      if (req.user.role !== 'parent') {
        res.status(403);
        throw new Error('Only parents can access this endpoint');
      }
      const parent = await User.findById(req.user._id)
        .populate({
          path: 'linkedStudents',
          select: 'fullName admissionNumber currentClass',
          populate: { path: 'currentClass', select: 'name level' },
        });
      res.json({ children: parent?.linkedStudents || [] });
    } catch (err) { next(err); }
};
  

exports.smsTest = async (req, res, next) => {
    try {
      const { to } = req.body;
      const { normaliseNgPhone } = require('../utils/phone');
      const { sendSms, getSmsMode } = require('../utils/sms');
  
      const e164 = normaliseNgPhone(to);
      if (!e164) { res.status(400); throw new Error('Invalid phone number'); }
  
      const result = await sendSms({
        to: e164,
        message: `Test SMS from your school portal. Time: ${new Date().toLocaleString()}`,
      });
  
      res.json({
        message: `SMS dispatched via ${getSmsMode()} mode`,
        provider: getSmsMode(),
        delivered: result.delivered,
        to: e164,
      });
    } catch (err) { next(err); }
};
  
// GET /api/users/audit-log?action=&page=&limit=
exports.getAuditLog = async (req, res, next) => {
    try {
      const AuditLog = require('../models/AuditLog');
      const { action, page = 1, limit = 50 } = req.query;
  
      const filter = {};
      if (action) filter.action = action;
  
      const pageNum = Math.max(1, Number(page));
      const limitNum = Math.min(200, Math.max(1, Number(limit)));
      const skip = (pageNum - 1) * limitNum;
  
      const [logs, total, actions] = await Promise.all([
        AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
        AuditLog.countDocuments(filter),
        AuditLog.distinct('action'),
      ]);
  
      res.json({
        count: logs.length,
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
        actions: actions.sort(),
        logs,
      });
    } catch (err) { next(err); }
  };