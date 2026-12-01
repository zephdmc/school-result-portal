// server/controllers/classController.js
const Class = require('../models/Class');

// GET /api/classes  (any authenticated role)
exports.listClasses = async (req, res, next) => {
  try {
    const classes = await Class.find()
      .populate('nextClass', 'name level')
      .sort({ level: 1, name: 1 });
    res.json({ count: classes.length, classes });
  } catch (err) {
    next(err);
  }
};