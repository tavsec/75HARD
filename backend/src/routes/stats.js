'use strict';

const { Router } = require('express');
const requireAuth = require('../middleware/auth');
const { computeStats } = require('../lib/stats');

const router = Router();
router.use(requireAuth);

// GET /api/stats
router.get('/', (req, res) => {
  const attempt = req.db
    .prepare('SELECT * FROM attempts WHERE user_id = ? AND is_active = 1 LIMIT 1')
    .get(req.user.id);
  if (!attempt) return res.status(404).json({ error: 'No active attempt' });

  const stats = computeStats(req.db, attempt.id, req.user.id);
  res.json(stats);
});

module.exports = router;
