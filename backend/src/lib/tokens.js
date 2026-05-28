'use strict';

const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { v4: uuid } = require('uuid');

function signAccessToken(userId, email, username) {
  return jwt.sign(
    { sub: userId, email, username },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

function generateRefreshToken() {
  return uuid();
}

function hashToken(token) {
  return bcrypt.hashSync(token, 10);
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

/**
 * Checks all non-expired refresh token rows for this user against the raw token.
 * Returns true if any row matches.
 */
function checkRefreshToken(db, rawToken, userId) {
  const now = new Date().toISOString();
  const rows = db
    .prepare('SELECT token_hash FROM refresh_tokens WHERE user_id = ? AND expires_at > ?')
    .all(userId, now);
  for (const row of rows) {
    if (bcrypt.compareSync(rawToken, row.token_hash)) {
      return true;
    }
  }
  return false;
}

module.exports = { signAccessToken, generateRefreshToken, hashToken, verifyAccessToken, checkRefreshToken };
