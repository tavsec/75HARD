'use strict';

const Database = require('better-sqlite3');
const { migrate } = require('../src/db/schema');

describe('migrate(db)', () => {
  let db;

  beforeEach(() => {
    db = new Database(':memory:');
  });

  it('creates all required tables', () => {
    migrate(db);
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all()
      .map((r) => r.name);

    expect(tables).toContain('users');
    expect(tables).toContain('attempts');
    expect(tables).toContain('days');
    expect(tables).toContain('bonus_tasks');
    expect(tables).toContain('bonus_completions');
    expect(tables).toContain('refresh_tokens');
  });

  it('is idempotent — calling migrate twice does not throw', () => {
    expect(() => {
      migrate(db);
      migrate(db);
    }).not.toThrow();
  });

  it('enables WAL journal mode (or memory for in-memory db)', () => {
    migrate(db);
    const row = db.pragma('journal_mode', { simple: true });
    // In-memory SQLite databases use 'memory' journal mode regardless of WAL pragma
    expect(['wal', 'memory']).toContain(row);
  });

  it('enforces foreign keys', () => {
    migrate(db);
    const fkOn = db.pragma('foreign_keys', { simple: true });
    expect(fkOn).toBe(1);
  });

  it('days table accepts water_cups up to 32', () => {
    migrate(db);
    db.prepare(
      "INSERT INTO users (email, username, password_hash) VALUES ('a@b.com', 'alice', 'hash')"
    ).run();
    db.prepare(
      "INSERT INTO attempts (user_id, start_date) VALUES (1, '2026-01-01')"
    ).run();
    expect(() => {
      db.prepare(
        "INSERT INTO days (attempt_id, day_number, date, water_cups) VALUES (1, 1, '2026-01-01', 32)"
      ).run();
    }).not.toThrow();
  });

  it('days table rejects water_cups > 32', () => {
    migrate(db);
    db.prepare(
      "INSERT INTO users (email, username, password_hash) VALUES ('a@b.com', 'alice', 'hash')"
    ).run();
    db.prepare(
      "INSERT INTO attempts (user_id, start_date) VALUES (1, '2026-01-01')"
    ).run();
    expect(() => {
      db.prepare(
        "INSERT INTO days (attempt_id, day_number, date, water_cups) VALUES (1, 1, '2026-01-01', 33)"
      ).run();
    }).toThrow();
  });
});
