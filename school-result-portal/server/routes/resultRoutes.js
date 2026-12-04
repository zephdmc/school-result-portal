// server/routes/resultRoutes.js
const express = require('express');
const multer = require('multer');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const ok = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/octet-stream', // some browsers send this for .xlsx
    ].includes(file.mimetype);
    if (!ok) return cb(new Error('Only .xlsx files are accepted'));
    cb(null, true);
  },
});


const {
    checkPublicResult,
    downloadPublicResult,
  } = require('../controllers/publicResultController');
const {
  batchSave, submitBatch, listByStatus,
  approve, reject, publish, myResults,
} = require('../controllers/resultController');


// const upload = multer({
//     storage: multer.memoryStorage(),
//     limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
//     fileFilter: (req, file, cb) => {
//       const ok = [
//         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
//         'application/vnd.ms-excel',
//         'application/octet-stream', // some browsers send this for .xlsx
//       ].includes(file.mimetype);
//       if (!ok) return cb(new Error('Only .xlsx files are accepted'));
//       cb(null, true);
//     },
//   });
  
const {
    downloadTemplate, previewImport, commitImport,
  } = require('../controllers/bulkImportController');
const { protect, authorize } = require('../middleware/auth');
const { downloadReportCard, downloadBatchZip } = require('../controllers/reportCardController');
const { parentViewResults } = require('../controllers/resultController');  
const { audit } = require('../middleware/audit');
const router = express.Router();
// Public result checker — no portal login required
router.post('/public-check', checkPublicResult);
router.post('/public-download', downloadPublicResult);

router.use(protect);

// add alongside the existing routes
router.get('/report-card/:studentId', downloadReportCard);
router.get('/report-cards-batch', authorize('admin'), downloadBatchZip);
router.get('/parent-view/:studentId', authorize('parent'), parentViewResults);

// Teacher
router.post('/batch', authorize('teacher'), batchSave);
router.post('/submit', authorize('teacher'), submitBatch);
router.get('/import-template', authorize('teacher', 'admin'), downloadTemplate);
router.post('/import-preview', authorize('teacher', 'admin'), upload.single('file'), previewImport);
router.post('/import-commit', authorize('teacher', 'admin'), upload.single('file'), commitImport);
// Admin
router.get('/', authorize('admin'), listByStatus);
router.post('/approve', authorize('admin'), audit('result.approve', 'Result'), approve);
router.post('/reject', authorize('admin'), audit('result.reject', 'Result'), reject);
router.post('/publish', authorize('admin'), audit('result.publish', 'Result'), publish);

// Student
router.get('/my-results', authorize('student'), myResults);

module.exports = router;