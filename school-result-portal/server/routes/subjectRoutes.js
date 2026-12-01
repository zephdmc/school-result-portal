
const express = require('express');

const {
  createSubject,
  listSubjects,
} = require('../controllers/subjectController');
const { audit } = require('../middleware/audit');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All subject routes require authentication
router.use(protect);

// Only administrators can create subjects
router.post('/', authorize('admin'), createSubject);

// Authenticated users can view subjects
router.get('/', listSubjects);
router.post('/', authorize('admin'), audit('subject.create', 'Subject'), createSubject);
module.exports = router;
