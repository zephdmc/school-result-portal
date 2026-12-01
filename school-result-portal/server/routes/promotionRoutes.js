// server/routes/promotionRoutes.js
const express = require('express');
const {
  upsertRule, listRules, deleteRule,
  preview, execute,
  listLogs, getLog,
} = require('../controllers/promotionController');
const { protect, authorize } = require('../middleware/auth');
const { audit } = require('../middleware/audit');

const router = express.Router();

router.use(protect, authorize('admin'));

// Rules
router.post('/rules', audit('promotion.rule_upsert', 'PromotionRule'), upsertRule);
router.get('/rules', listRules);
router.delete('/rules/:id', audit('promotion.rule_delete', 'PromotionRule'), deleteRule);
// Preview / Run
router.post('/preview', preview);
router.post('/run', audit('promotion.run', 'PromotionLog'), execute);
router.post('/run', execute);

// Logs
router.get('/logs', listLogs);
router.get('/logs/:id', getLog);

module.exports = router;