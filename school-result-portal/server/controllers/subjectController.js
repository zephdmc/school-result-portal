// server/controllers/subjectController.js
const Subject = require('../models/Subject');

// POST /api/subjects  (admin only)
exports.createSubject = async (req, res, next) => {
  try {
    const { name, code, isCore } = req.body;

    if (!name || !code) {
      res.status(400);
      throw new Error('name and code are required');
    }

    const subject = await Subject.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      isCore: Boolean(isCore),
    });

    res.status(201).json({ message: 'Subject created', subject });
  } catch (err) {
    if (err.code === 11000) {
      res.status(409);
      const field = Object.keys(err.keyValue)[0];
      return next(new Error(`Subject ${field} '${err.keyValue[field]}' already exists`));
    }
    next(err);
  }
};

// GET /api/subjects  (any authenticated role)
exports.listSubjects = async (req, res, next) => {
  try {
    const subjects = await Subject.find().sort({ isCore: -1, name: 1 });
    res.json({ count: subjects.length, subjects });
  } catch (err) {
    next(err);
  }
};