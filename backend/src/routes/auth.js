'use strict';

const { Router } = require('express');
const bcrypt = require('bcrypt');
const { signAccessToken, generateRefreshToken, hashToken, checkRefreshToken } = require('../lib/tokens');

const router = Router();

const REFRESH_TOKEN_TTL_DAYS = 30;

function refreshTokenExpiry() {
  const d = new Date();
  d.setDate(d.getDate() + REFRESH_TOKEN_TTL_DAYS);
  return d.toISOString();
}

function issueTokenPair(db, user) {
  const accessToken = signAccessToken(user.id, user.email, user.username);
  const rawRefresh = generateRefreshToken();
  const tokenHash = hashToken(rawRefresh);
  const expiresAt = refreshTokenExpiry();
  db.prepare(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
  ).run(user.id, tokenHash, expiresAt);
  return { accessToken, refreshToken: rawRefresh };
}

function safeUser(user) {
  const { password_hash, ...safe } = user;
  return safe;
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { email, username, password } = req.body || {};
  if (!email || !username || !password) {
    return res.status(400).json({ error: 'email, username, and password are required' });
  }

  const db = req.db;
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ? OR username = ?')
    .get(email, username);
  if (existing) {
    return res.status(409).json({ error: 'Email or username already taken' });
  }

  const password_hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare('INSERT INTO users (email, username, password_hash) VALUES (?, ?, ?)')
    .run(email, username, password_hash);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const tokens = issueTokenPair(db, user);

  res.status(201).json({ user: safeUser(user), ...tokens });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const db = req.db;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const tokens = issueTokenPair(db, user);
  res.json({ user: safeUser(user), ...tokens });
});

// POST /api/auth/refresh
router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken is required' });
  }

  const db = req.db;
  const now = new Date().toISOString();

  // Find all non-expired rows; bcrypt-compare each
  const rows = db
    .prepare('SELECT id, user_id, token_hash FROM refresh_tokens WHERE expires_at > ?')
    .all(now);

  let matchedRow = null;
  for (const row of rows) {
    if (bcrypt.compareSync(refreshToken, row.token_hash)) {
      matchedRow = row;
      break;
    }
  }

  if (!matchedRow) {
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }

  // Delete the old token (rotation)
  db.prepare('DELETE FROM refresh_tokens WHERE id = ?').run(matchedRow.id);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(matchedRow.user_id);
  const tokens = issueTokenPair(db, user);
  res.json(tokens);
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  const { refreshToken } = req.body || {};
  if (refreshToken) {
    const db = req.db;
    const now = new Date().toISOString();
    const rows = db
      .prepare('SELECT id, token_hash FROM refresh_tokens WHERE expires_at > ?')
      .all(now);
    for (const row of rows) {
      if (bcrypt.compareSync(refreshToken, row.token_hash)) {
        db.prepare('DELETE FROM refresh_tokens WHERE id = ?').run(row.id);
        break;
      }
    }
  }
  res.status(204).send();
});

module.exports = router;
