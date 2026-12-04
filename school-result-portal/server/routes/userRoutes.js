
const express = require('express');

const {
  getMyContact,
  updateMyContact,
  setUserContact,
} = require('../controllers/contactController');

const {
  registerUser,
  listUsers,
  toggleActive,
  adminResetPassword,
  setLinkedStudents,
  myChildren,
  smsTest,
} = require('../controllers/userController');

const {
  downloadUserTemplate,
  previewUserImport,
  commitUserImport,
} = require('../controllers/bulkUserImportController');

const {
  downloadTemplate,
  previewImport,
  commitImport,
} = require('../controllers/bulkImportController');

const { protect, authorize } = require('../middleware/auth');
const { passwordLimiter } = require('../middleware/rateLimiter');
const { audit } = require('../middleware/audit');
const { getAuditLog } = require('../controllers/auditController');

const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/octet-stream',
    ].includes(file.mimetype);

    if (!ok) {
      return cb(new Error('Only .xlsx files are accepted'));
    }

    cb(null, true);
  },
});

const router = express.Router();

// Parent self-service
router.get('/my-children', protect, authorize('parent'), myChildren);

// Only authenticated administrators can access the routes below
router.use(protect, authorize('admin'));

// ==========================================
// BULK USER IMPORT
// ==========================================

router.get('/bulk-import/template', downloadUserTemplate);

router.post(
  '/bulk-import/preview',
  upload.single('file'),
  previewUserImport
);

router.post(
  '/bulk-import/commit',
  audit('user.bulk_import', 'User'),
  upload.single('file'),
  commitUserImport
);

// ==========================================
// AUDIT LOG
// ==========================================

router.get('/audit-log', getAuditLog);

// ==========================================
// USER MANAGEMENT
// ==========================================

router.post('/', audit('user.create', 'User'), registerUser);

router.get('/', listUsers);

router.put(
  '/:id/contact',
  audit('user.update_contact', 'User'),
  setUserContact
);

router.post('/sms-test', smsTest);

router.patch(
  '/:id/toggle-active',
  audit('user.toggle_active', 'User'),
  toggleActive
);

router.post(
  '/:id/reset-password',
  passwordLimiter,
  audit('user.reset_password', 'User'),
  adminResetPassword
);

router.put(
  '/:id/linked-students',
  audit('user.link_students', 'User'),
  setLinkedStudents
);

// ==========================================
// EXISTING RESULT BULK IMPORT
// ==========================================

router.get(
  '/import-template',
  authorize('teacher', 'admin'),
  downloadTemplate
);

router.post(
  '/import-preview',
  authorize('teacher', 'admin'),
  upload.single('file'),
  previewImport
);

router.post(
  '/import-commit',
  authorize('teacher', 'admin'),
  upload.single('file'),
  commitImport
);

// ==========================================
// SELF-SERVICE CONTACT
// ==========================================

router.get('/me/contact', protect, getMyContact);
router.put('/me/contact', protect, updateMyContact);

module.exports = router;
