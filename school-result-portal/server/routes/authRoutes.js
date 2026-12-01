// server/routes/authRoutes.js
const express = require('express');
const { login, getMe, changePassword, forgotPassword, resetPassword, } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { loginLimiter, passwordLimiter } = require('../middleware/rateLimiter');


const router = express.Router();

router.post('/login', loginLimiter, login);
router.get('/me', protect, getMe);
router.patch('/change-password', protect, passwordLimiter, changePassword);

// Password recovery — rate-limited at passwordLimiter level
router.post('/forgot-password', passwordLimiter, forgotPassword);
router.post('/reset-password', passwordLimiter, resetPassword);

module.exports = router;