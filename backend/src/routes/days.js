'use strict';

const path = require('path');
const { Router } = require('express');
const requireAuth = require('../middleware/auth');
const { createUpload } = require('../middleware/upload');
const { computeCompleted, computeDayDate } = require('../lib/dayUtils');

const router = Router();
router.use(requireAuth);

const ALLOWED_DAY_FIELDS = ['workout1', 'workout2', 'diet', 'water_cups', 'reading', 'notes', 'pages_read', 'book'];

function getActiveAttempt(db, userId) {
  return db.prepare('SELECT * FROM attempts WHERE user_id = ? AND is_active = 1 LIMIT 1').get(userId);
}

function withCompleted(day) {
  if (!day) return null;
  return { ...day, completed: computeCompleted(day) };
}

function validateDayNumber(n, res) {
  const num = parseInt(n, 10);
  if (isNaN(num) || num < 1 || num > 75) {
    res.status(400).json({ error: 'Day number must be between 1 and 75' });
    return null;
  }
  return num;
}

// GET /api/days
router.get('/', (req, res) => {
  const attempt = getActiveAttempt(req.db, req.user.id);
  const attemptId = req.query.attempt_id ? parseInt(req.query.attempt_id, 10) : attempt?.id;
  if (!attemptId) return res.json([]);

  const days = req.db
    .prepare('SELECT * FROM days WHERE attempt_id = ? ORDER BY day_number ASC')
    .all(attemptId);
  res.json(days.map(withCompleted));
});

// GET /api/days/:n
router.get('/:n', (req, res) => {
  const n = validateDayNumber(req.params.n, res);
  if (n === null) return;

  const attempt = getActiveAttempt(req.db, req.user.id);
  const attemptId = req.query.attempt_id ? parseInt(req.query.attempt_id, 10) : attempt?.id;
  if (!attemptId) return res.status(404).json({ error: 'No active attempt' });

  const day = req.db
    .prepare('SELECT * FROM days WHERE attempt_id = ? AND day_number = ?')
    .get(attemptId, n);
  res.json(day ? withCompleted(day) : null);
});

// PUT /api/days/:n
router.put('/:n', (req, res) => {
  const n = validateDayNumber(req.params.n, res);
  if (n === null) return;

  const attempt = getActiveAttempt(req.db, req.user.id);
  if (!attempt) return res.status(404).json({ error: 'No active attempt' });

  const db = req.db;
  const date = computeDayDate(attempt.start_date, n);

  // Upsert the day row
  const existing = db.prepare('SELECT * FROM days WHERE attempt_id = ? AND day_number = ?').get(attempt.id, n);

  if (!existing) {
    db.prepare(
      'INSERT INTO days (attempt_id, day_number, date) VALUES (?, ?, ?)'
    ).run(attempt.id, n, date);
  }

  // Apply whitelisted updates
  const updates = {};
  for (const field of ALLOWED_DAY_FIELDS) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  if (Object.keys(updates).length > 0) {
    const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
    const values = [...Object.values(updates), attempt.id, n];
    db.prepare(`UPDATE days SET ${setClauses} WHERE attempt_id = ? AND day_number = ?`).run(...values);
  }

  const day = db.prepare('SELECT * FROM days WHERE attempt_id = ? AND day_number = ?').get(attempt.id, n);
  res.json(withCompleted(day));
});

// POST /api/days/:n/photo
router.post('/:n/photo', (req, res, next) => {
  const n = validateDayNumber(req.params.n, res);
  if (n === null) return;

  const attempt = getActiveAttempt(req.db, req.user.id);
  if (!attempt) return res.status(404).json({ error: 'No active attempt' });

  const dataDir = process.env.DATA_DIR || './data';
  req.photoDestDir = path.join(dataDir, 'photos', String(req.user.id), String(attempt.id));
  req.photoFilename = `day_${n}`;

  const upload = createUpload();
  upload.single('photo')(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) return res.status(400).json({ error: 'No photo file provided' });

    const ext = path.extname(req.file.filename) || path.extname(req.file.originalname) || '.jpg';
    const relPath = `${req.user.id}/${attempt.id}/day_${n}${ext}`;
    const now = new Date().toISOString();

    const db = req.db;
    const date = computeDayDate(attempt.start_date, n);
    const existing = db.prepare('SELECT * FROM days WHERE attempt_id = ? AND day_number = ?').get(attempt.id, n);

    if (!existing) {
      db.prepare('INSERT INTO days (attempt_id, day_number, date) VALUES (?, ?, ?)').run(attempt.id, n, date);
    }

    db.prepare(
      'UPDATE days SET photo_path = ?, photo_uploaded_at = ? WHERE attempt_id = ? AND day_number = ?'
    ).run(relPath, now, attempt.id, n);

    res.json({ photo_url: `/api/photos/${relPath}` });
  });
});

// PUT /api/days/:n/bonus/:bonusTaskId
router.put('/:n/bonus/:bonusTaskId', (req, res) => {
  const n = validateDayNumber(req.params.n, res);
  if (n === null) return;

  const attempt = getActiveAttempt(req.db, req.user.id);
  if (!attempt) return res.status(404).json({ error: 'No active attempt' });

  const db = req.db;
  const date = computeDayDate(attempt.start_date, n);
  const existing = db.prepare('SELECT * FROM days WHERE attempt_id = ? AND day_number = ?').get(attempt.id, n);

  if (!existing) {
    db.prepare('INSERT INTO days (attempt_id, day_number, date) VALUES (?, ?, ?)').run(attempt.id, n, date);
  }

  const day = db.prepare('SELECT * FROM days WHERE attempt_id = ? AND day_number = ?').get(attempt.id, n);
  const bonusTaskId = parseInt(req.params.bonusTaskId, 10);
  const done = req.body.done ? 1 : 0;

  db.prepare(`
    INSERT INTO bonus_completions (day_id, bonus_task_id, done)
    VALUES (?, ?, ?)
    ON CONFLICT(day_id, bonus_task_id) DO UPDATE SET done = excluded.done
  `).run(day.id, bonusTaskId, done);

  const completion = db
    .prepare('SELECT * FROM bonus_completions WHERE day_id = ? AND bonus_task_id = ?')
    .get(day.id, bonusTaskId);
  res.json(completion);
});

module.exports = router;
