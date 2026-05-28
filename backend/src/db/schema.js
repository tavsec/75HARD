'use strict';

function migrate(db) {
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT UNIQUE NOT NULL,
      username      TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      accent        TEXT NOT NULL DEFAULT '#22C55E',
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS attempts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      start_date  TEXT NOT NULL,
      ended_at    TEXT,
      reset_day   INTEGER,
      is_active   INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS days (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      attempt_id        INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
      day_number        INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 75),
      date              TEXT NOT NULL,
      workout1          INTEGER NOT NULL DEFAULT 0,
      workout2          INTEGER NOT NULL DEFAULT 0,
      diet              INTEGER NOT NULL DEFAULT 0,
      water_cups        INTEGER NOT NULL DEFAULT 0 CHECK (water_cups >= 0 AND water_cups <= 32),
      reading           INTEGER NOT NULL DEFAULT 0,
      photo_path        TEXT,
      photo_uploaded_at TEXT,
      notes             TEXT NOT NULL DEFAULT '',
      pages_read        INTEGER NOT NULL DEFAULT 0,
      book              TEXT NOT NULL DEFAULT '',
      UNIQUE(attempt_id, day_number)
    );

    CREATE TABLE IF NOT EXISTS bonus_tasks (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      attempt_id  INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
      label       TEXT NOT NULL,
      sort_order  INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bonus_completions (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      day_id        INTEGER NOT NULL REFERENCES days(id) ON DELETE CASCADE,
      bonus_task_id INTEGER NOT NULL REFERENCES bonus_tasks(id) ON DELETE CASCADE,
      done          INTEGER NOT NULL DEFAULT 0,
      UNIQUE(day_id, bonus_task_id)
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash  TEXT UNIQUE NOT NULL,
      expires_at  TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_days_attempt      ON days(attempt_id);
    CREATE INDEX IF NOT EXISTS idx_attempts_user     ON attempts(user_id);
    CREATE INDEX IF NOT EXISTS idx_bonus_tasks_attempt ON bonus_tasks(attempt_id);
  `);
}

module.exports = { migrate };
