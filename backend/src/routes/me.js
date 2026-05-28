'use strict';

const { Router } = require('express');
const requireAuth = require('../middleware/auth');

const router = Router();

router.use(requireAuth);

// GET /api/me
router.get('/', (req, res) => {
  const user = req.db.prepare('SELECT id, email, username, accent, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// PATCH /api/me
router.patch('/', (req, res) => {
  const allowed = ['accent'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  if (Object.keys(updates).length === 0) {
    const user = req.db.prepare('SELECT id, email, username, accent, created_at FROM users WHERE id = ?').get(req.user.id);
    return res.json(user);
  }

  const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
  const values = [...Object.values(updates), req.user.id];
  req.db.prepare(`UPDATE users SET ${setClauses} WHERE id = ?`).run(...values);

  const user = req.db.prepare('SELECT id, email, username, accent, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

module.exports = router;
