// server/routes/assignmentRoutes.js
const express = require('express');
const {
  createAssignment, listAssignments, listMine,
  deleteAssignment, getRoster,
} = require('../controllers/assignmentController');
// const { protect, restrictTo } = require('../middleware/auth');
const { protect, authorize } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const router = express.Router();

router.use(protect);

router.get('/mine', authorize('teacher', 'admin'), listMine);
router.get('/:id/roster', getRoster);
router.get('/', authorize('admin'), listAssignments);
router.post('/', authorize('admin'), audit('assignment.create', 'TeacherAssignment'), createAssignment);
router.delete('/:id', authorize('admin'), audit('assignment.delete', 'TeacherAssignment'), deleteAssignment);

module.exports = router;