'use strict';

const { Router } = require('express');
const requireAuth = require('../middleware/auth');

const router = Router();
router.use(requireAuth);

function getActiveAttempt(db, userId) {
  return db.prepare('SELECT * FROM attempts WHERE user_id = ? AND is_active = 1 LIMIT 1').get(userId);
}

// GET /api/bonus-tasks
router.get('/', (req, res) => {
  const attempt = getActiveAttempt(req.db, req.user.id);
  const attemptId = req.query.attempt_id ? parseInt(req.query.attempt_id, 10) : attempt?.id;
  if (!attemptId) return res.json([]);

  const tasks = req.db
    .prepare('SELECT * FROM bonus_tasks WHERE attempt_id = ? ORDER BY sort_order ASC, id ASC')
    .all(attemptId);
  res.json(tasks);
});

// POST /api/bonus-tasks
router.post('/', (req, res) => {
  const { label } = req.body || {};
  if (!label) return res.status(400).json({ error: 'label is required' });

  const attempt = getActiveAttempt(req.db, req.user.id);
  if (!attempt) return res.status(404).json({ error: 'No active attempt' });

  const result = req.db
    .prepare('INSERT INTO bonus_tasks (attempt_id, label) VALUES (?, ?)')
    .run(attempt.id, label);

  const task = req.db.prepare('SELECT * FROM bonus_tasks WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(task);
});

// PATCH /api/bonus-tasks/:id
router.patch('/:id', (req, res) => {
  const db = req.db;

  const task = db
    .prepare('SELECT * FROM bonus_tasks WHERE id = ? AND attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)')
    .get(req.params.id, req.user.id);
  if (!task) return res.status(404).json({ error: 'Bonus task not found' });

  const allowed = ['label', 'sort_order'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  if (Object.keys(updates).length > 0) {
    const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
    const values = [...Object.values(updates), task.id];
    db.prepare(`UPDATE bonus_tasks SET ${setClauses} WHERE id = ?`).run(...values);
  }

  const updated = db.prepare('SELECT * FROM bonus_tasks WHERE id = ?').get(task.id);
  res.json(updated);
});

// DELETE /api/bonus-tasks/:id
router.delete('/:id', (req, res) => {
  const task = req.db
    .prepare('SELECT * FROM bonus_tasks WHERE id = ? AND attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)')
    .get(req.params.id, req.user.id);
  if (!task) return res.status(404).json({ error: 'Bonus task not found' });

  req.db.prepare('DELETE FROM bonus_tasks WHERE id = ?').run(task.id);
  res.status(204).send();
});

module.exports = router;
