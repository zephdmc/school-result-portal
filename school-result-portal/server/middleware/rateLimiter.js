// server/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

// Strict on login — 5 attempts / 15 min / IP
exports.loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      'Too many login attempts from this IP. Try again in 15 minutes.',
  },
  skipSuccessfulRequests: true, // only count failures
});

// Loose on general API — 300 req / 15 min / IP
exports.generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down.' },
});

// Tight on password-change endpoints — 10 / 15 min
exports.passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many password attempts. Try again later.' },
});