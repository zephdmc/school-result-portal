// // server/middleware/auth.js  - CommonJS
// console.log('[auth] JWT_SECRET at module load:', !!process.env.JWT_SECRET, 'len=', (process.env.JWT_SECRET || '').length);
// const jwt = require('jsonwebtoken');
// const User = require('../models/User');

// exports.protect = async (req, res, next) => {
//   try {
//     const header = req.headers.authorization || '';
//     const token = header.startsWith('Bearer ') ? header.slice(7) : null;

//     if (!token) {
//       return res.status(401).json({ message: 'Not authorized - no token' });
//     }

//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     const userId = decoded.id || decoded.userId || decoded._id;
//     const user = await User.findById(userId).select('-password');

//     if (!user) {
//       return res.status(401).json({ message: 'User no longer exists' });
//     }

//     req.user = user;
//     next();
//   } catch (err) {
//     res.status(401).json({ message: 'Not authorized - invalid token' });
//   }
// };

// // Optional - add later if you have role-based routes
// exports.authorize = (...roles) => (req, res, next) => {
//   if (!req.user || !roles.includes(req.user.role)) {
//     return res.status(403).json({ message: 'Forbidden - insufficient role' });
//   }
//   next();
// };

// server/middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// exports.protect = async (req, res, next) => {
//   const header = req.headers.authorization || '';
//   const token = header.startsWith('Bearer ') ? header.slice(7) : null;

//   if (!token) {
//     console.log('[protect] NO TOKEN — header was:', header || '(empty)');
//     return res.status(401).json({ message: 'no token', reason: 'no token' });
//   }

//   let decoded;
//   try {
//     decoded = jwt.verify(token, process.env.JWT_SECRET);
//   } catch (err) {
//     console.log('[protect] jwt.verify FAILED:', err.name, '-', err.message);
//     console.log('[protect] token was:', token.slice(0, 30) + '...');
//     console.log('[protect] secret len:', (process.env.JWT_SECRET || '').length);
//     return res.status(401).json({ message: 'invalid token', reason: err.message });
//   }

//   const userId = decoded.id || decoded.userId || decoded._id;
//   console.log('[protect] decoded ok, userId =', userId);

//   let user;
//   try {
//     user = await User.findById(userId).select('-password');
//   } catch (err) {
//     console.log('[protect] findById THREW:', err.name, '-', err.message);
//     return res.status(500).json({ message: 'lookup failed', reason: err.message });
//   }

//   if (!user) {
//     console.log('[protect] user NOT FOUND for id:', userId);
//     return res.status(401).json({ message: 'user not found', reason: 'user deleted or wrong db' });
//   }

//   console.log('[protect] OK — user', user.email, 'role', user.role);
//   req.user = user;
//   next();
// };


exports.protect = async (req, res, next) => {
    try {
      let token;
      if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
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
      if ((decoded.version ?? 0) !== (user.tokenVersion ?? 0)) {
        res.status(401);
        throw new Error('Session invalidated — your password has been changed. Please log in again.');
      }
  
      req.user = user;
      next();
    } catch (err) {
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
  
exports.authorize = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden - insufficient role' });
    }
    next();
  };
  