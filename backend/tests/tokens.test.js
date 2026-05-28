'use strict';

const { signAccessToken, generateRefreshToken, hashToken, verifyAccessToken, checkRefreshToken } = require('../src/lib/tokens');
const Database = require('better-sqlite3');
const { migrate } = require('../src/db/schema');

describe('tokens', () => {
  describe('signAccessToken / verifyAccessToken', () => {
    it('produces a JWT starting with ey', () => {
      const token = signAccessToken(1, 'a@b.com', 'alice');
      expect(token).toMatch(/^ey/);
    });

    it('verifyAccessToken returns payload with sub', () => {
      const token = signAccessToken(42, 'x@y.com', 'bob');
      const payload = verifyAccessToken(token);
      expect(payload.sub).toBe(42);
      expect(payload.email).toBe('x@y.com');
      expect(payload.username).toBe('bob');
    });

    it('verifyAccessToken throws on tampered token', () => {
      const token = signAccessToken(1, 'a@b.com', 'alice') + 'x';
      expect(() => verifyAccessToken(token)).toThrow();
    });
  });

  describe('generateRefreshToken', () => {
    it('returns a non-empty string', () => {
      const t = generateRefreshToken();
      expect(typeof t).toBe('string');
      expect(t.length).toBeGreaterThan(10);
    });

    it('returns unique values each call', () => {
      expect(generateRefreshToken()).not.toBe(generateRefreshToken());
    });
  });

  describe('hashToken', () => {
    it('returns a bcrypt hash string', () => {
      const hash = hashToken('some-token');
      expect(hash).toMatch(/^\$2b\$/);
    });
  });

  describe('checkRefreshToken', () => {
    let db;
    beforeEach(() => {
      db = new Database(':memory:');
      migrate(db);
      db.prepare(
        "INSERT INTO users (email, username, password_hash) VALUES ('a@b.com', 'alice', 'x')"
      ).run();
    });

    it('returns true when a valid non-expired token exists', () => {
      const rawToken = generateRefreshToken();
      const hash = hashToken(rawToken);
      const expires = new Date(Date.now() + 86400000).toISOString();
      db.prepare(
        'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (1, ?, ?)'
      ).run(hash, expires);
      expect(checkRefreshToken(db, rawToken, 1)).toBe(true);
    });

    it('returns false when token does not match', () => {
      const hash = hashToken('correct-token');
      const expires = new Date(Date.now() + 86400000).toISOString();
      db.prepare(
        'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (1, ?, ?)'
      ).run(hash, expires);
      expect(checkRefreshToken(db, 'wrong-token', 1)).toBe(false);
    });

    it('returns false when token is expired', () => {
      const rawToken = generateRefreshToken();
      const hash = hashToken(rawToken);
      const expires = new Date(Date.now() - 1000).toISOString();
      db.prepare(
        'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (1, ?, ?)'
      ).run(hash, expires);
      expect(checkRefreshToken(db, rawToken, 1)).toBe(false);
    });
  });
});
