'use strict';

const { Router } = require('express');
const requireAuth = require('../middleware/auth');

const router = Router();

router.use(requireAuth);

// GET /api/attempts — list all attempts, newest first
router.get('/', (req, res) => {
  const attempts = req.db
    .prepare('SELECT * FROM attempts WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  res.json(attempts);
});

// GET /api/attempts/active — must come before /:id
router.get('/active', (req, res) => {
  const attempt = req.db
    .prepare('SELECT * FROM attempts WHERE user_id = ? AND is_active = 1 LIMIT 1')
    .get(req.user.id);
  res.json(attempt || null);
});

// POST /api/attempts — start a new attempt (deactivates current)
router.post('/', (req, res) => {
  const db = req.db;
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  db.prepare(
    'UPDATE attempts SET is_active = 0, ended_at = ? WHERE user_id = ? AND is_active = 1'
  ).run(now, req.user.id);

  const result = db
    .prepare('INSERT INTO attempts (user_id, start_date) VALUES (?, ?)')
    .run(req.user.id, today);

  const attempt = db.prepare('SELECT * FROM attempts WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(attempt);
});

// GET /api/attempts/:id
router.get('/:id', (req, res) => {
  const attempt = req.db
    .prepare('SELECT * FROM attempts WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
  res.json(attempt);
});

module.exports = router;
