// server/controllers/assignmentController.js
const TeacherAssignment = require('../models/TeacherAssignment');
const User = require('../models/User');
const Result = require('../models/Result');

// POST /api/assignments  (admin)
exports.createAssignment = async (req, res, next) => {
  try {
    const { teacherId, subjectId, classId, session } = req.body;

    if (!teacherId || !subjectId || !classId || !session) {
      res.status(400);
      throw new Error('teacherId, subjectId, classId, session are all required');
    }

    const teacher = await User.findOne({ _id: teacherId, role: 'teacher', isActive: true });
    if (!teacher) {
      res.status(400);
      throw new Error('Teacher not found or inactive');
    }

    const assignment = await TeacherAssignment.create({
      teacher: teacherId, subject: subjectId, class: classId, session,
    });

    const populated = await assignment.populate([
      { path: 'teacher', select: 'fullName email staffId' },
      { path: 'subject', select: 'name code' },
      { path: 'class',   select: 'name level' },
    ]);

    res.status(201).json({ message: 'Assignment created', assignment: populated });
  } catch (err) {
    if (err.code === 11000) {
      res.status(409);
      return next(new Error('That subject and class already has an assigned teacher this session'));
    }
    next(err);
  }
};

// GET /api/assignments  (admin)
exports.listAssignments = async (req, res, next) => {
  try {
    const { session } = req.query;
    const filter = session ? { session } : {};

    const assignments = await TeacherAssignment.find(filter)
      .populate('teacher', 'fullName staffId')
      .populate('subject', 'name code isCore')
      .populate('class', 'name level')
      .sort({ session: -1, 'class.name': 1 });

    res.json({ count: assignments.length, assignments });
  } catch (err) { next(err); }
};

// GET /api/assignments/mine  (teacher)
exports.listMine = async (req, res, next) => {
  try {
    const { session } = req.query;
    const filter = { teacher: req.user._id };
    if (session) filter.session = session;

    const assignments = await TeacherAssignment.find(filter)
      .populate('subject', 'name code isCore')
      .populate('class', 'name level')
      .sort({ 'class.name': 1 });

    // Attach student count + status summary
    const enriched = await Promise.all(
      assignments.map(async (a) => {
        const studentsInClass = await User.countDocuments({
          role: 'student',
          currentClass: a.class._id,
          isActive: true,
        });
        const resultCounts = await Result.aggregate([
          {
            $match: {
              class: a.class._id,
              subject: a.subject._id,
              session: a.session,
            },
          },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]);
        const counts = resultCounts.reduce(
          (acc, r) => ({ ...acc, [r._id]: r.count }), {}
        );
        return {
          ...a.toObject(),
          studentCount: studentsInClass,
          statusCounts: counts,
        };
      })
    );

    res.json({ count: enriched.length, assignments: enriched });
  } catch (err) { next(err); }
};

// DELETE /api/assignments/:id  (admin)
exports.deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await TeacherAssignment.findById(req.params.id);
    if (!assignment) {
      res.status(404);
      throw new Error('Assignment not found');
    }
    await assignment.deleteOne();
    res.json({ message: 'Assignment removed' });
  } catch (err) { next(err); }
};

// GET /api/assignments/:id/roster?term=First%20Term  (teacher-owner or admin)
exports.getRoster = async (req, res, next) => {
  try {
    const assignment = await TeacherAssignment.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('class', 'name level')
      .populate('teacher', 'fullName staffId');

    if (!assignment) {
      res.status(404);
      throw new Error('Assignment not found');
    }

    // Only the assigned teacher or an admin can view the roster
    const isOwner =
      req.user.role === 'admin' ||
      assignment.teacher._id.toString() === req.user._id.toString();
    if (!isOwner) {
      res.status(403);
      throw new Error('You are not assigned to this subject/class');
    }

    const term = req.query.term;
    if (!term) {
      res.status(400);
      throw new Error('term query parameter required');
    }

    const students = await User.find({
      role: 'student',
      currentClass: assignment.class._id,
      isActive: true,
    })
      .select('fullName admissionNumber')
      .sort({ fullName: 1 });

    const existingResults = await Result.find({
      subject: assignment.subject._id,
      class: assignment.class._id,
      session: assignment.session,
      term,
      student: { $in: students.map((s) => s._id) },
    });

    const byStudent = new Map(
      existingResults.map((r) => [r.student.toString(), r])
    );

    const roster = students.map((s) => ({
      student: { _id: s._id, fullName: s.fullName, admissionNumber: s.admissionNumber },
      result: byStudent.get(s._id.toString()) || null,
    }));

    res.json({ assignment, term, roster });
  } catch (err) { next(err); }
};