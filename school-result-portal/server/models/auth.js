// server/middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT and attach req.user (password excluded, class populated)
exports.protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401);
      throw new Error('Not authorised — no token provided');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select('-password')
      .populate('currentClass', 'name level');

    if (!user) {
      res.status(401);
      throw new Error('User no longer exists');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('Account is inactive. Contact the administrator.');
    }

    req.user = user;
    next();
  } catch (err) {
    // Normalise JWT errors into 401 with clean messages
    if (err.name === 'JsonWebTokenError') {
      res.status(401);
      return next(new Error('Invalid token'));
    }
    if (err.name === 'TokenExpiredError') {
      res.status(401);
      return next(new Error('Token expired — please log in again'));
    }
    next(err);
  }
};

// Role-based access gate — usage: restrictTo('admin'), restrictTo('admin', 'teacher')
exports.restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error('Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      res.status(403);
      return next(
        new Error(`Role '${req.user.role}' cannot perform this action`)
      );
    }
    next();
  };