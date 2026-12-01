// server/routes/classRoutes.js
const express = require('express');
const { listClasses } = require('../controllers/classController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', listClasses);

module.exports = router;