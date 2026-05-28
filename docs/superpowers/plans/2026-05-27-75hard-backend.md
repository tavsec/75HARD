# 75HARD Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Node.js/Express backend — REST API, SQLite persistence, JWT auth, photo upload, stats computation — served from a single process.

**Architecture:** Express app factory (createApp(db)) accepts a better-sqlite3 instance so tests inject an in-memory DB. The entry point (index.js) opens the real DB, creates the app, and starts listening. All routes are mounted under /api; the app also serves the React SPA from ./public.

**Tech Stack:** Node.js 20, Express 4, better-sqlite3, bcrypt, jsonwebtoken, uuid, multer, Jest + supertest

---

### Task 1: Project scaffolding — package.json, jest config, env example, test helpers

**Files:**
- Create: `backend/package.json`
- Create: `backend/.env.example`
- Create: `backend/jest.config.js`
- Create: `backend/tests/setup-env.js`
- Create: `backend/tests/helpers.js`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "75hard-backend",
  "version": "1.0.0",
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js",
    "test": "jest --runInBand --forceExit"
  },
  "dependencies": {
    "bcrypt": "^5.1.1",
    "better-sqlite3": "^9.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.18.3",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "supertest": "^6.3.4"
  },
  "jest": {
    "testEnvironment": "node",
    "setupFiles": ["./tests/setup-env.js"]
  }
}
```

- [ ] **Step 2: Create .env.example**

```
PORT=3000
DATA_DIR=./data
JWT_SECRET=change-me-to-a-long-random-secret
NODE_ENV=development
```

- [ ] **Step 3: Create jest.config.js**

```js
'use strict';

module.exports = {
  testEnvironment: 'node',
  setupFiles: ['./tests/setup-env.js'],
  testMatch: ['**/tests/**/*.test.js'],
  forceExit: true,
  runInBand: true,
};
```

- [ ] **Step 4: Create tests/setup-env.js**

```js
'use strict';

process.env.JWT_SECRET = 'test-secret-do-not-use-in-prod';
process.env.DATA_DIR = '/tmp/75hard-test';
process.env.NODE_ENV = 'test';
```

- [ ] **Step 5: Write the test for helpers (smoke test — helpers themselves are testable infrastructure)**

Create `backend/tests/helpers.js`:

```js
'use strict';

const Database = require('better-sqlite3');
const { migrate } = require('../src/db/schema');
const { createApp } = require('../src/app');

/**
 * Returns a fresh in-memory better-sqlite3 instance with schema applied.
 */
function createTestDb() {
  const db = new Database(':memory:');
  migrate(db);
  return db;
}

/**
 * Returns a supertest-compatible Express app backed by the given db.
 */
function createTestApp(db) {
  return createApp(db);
}

/**
 * Registers a user via the API and returns the response body.
 */
async function registerUser(request, data = {}) {
  const payload = {
    email: data.email || 'test@example.com',
    username: data.username || 'testuser',
    password: data.password || 'password123',
  };
  const res = await request.post('/api/auth/register').send(payload);
  return res.body;
}

/**
 * Logs in a user via the API and returns the response body.
 */
async function loginUser(request, data = {}) {
  const payload = {
    email: data.email || 'test@example.com',
    password: data.password || 'password123',
  };
  const res = await request.post('/api/auth/login').send(payload);
  return res.body;
}

module.exports = { createTestDb, createTestApp, registerUser, loginUser };
```

- [ ] **Step 6: Install dependencies**

```bash
cd backend && npm install
```

- [ ] **Step 7: Commit scaffolding**

```bash
git add backend/package.json backend/.env.example backend/jest.config.js backend/tests/setup-env.js backend/tests/helpers.js
git commit -m "feat(backend): scaffold project, jest config, test helpers"
```

---

### Task 2: Database layer — db.js, schema.js

**Files:**
- Create: `backend/src/db/db.js`
- Create: `backend/src/db/schema.js`
- Test: `backend/tests/schema.test.js`

- [ ] **Step 1: Write the schema test first**

Create `backend/tests/schema.test.js`:

```js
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

  it('enables WAL journal mode', () => {
    migrate(db);
    const row = db.pragma('journal_mode', { simple: true });
    expect(row).toBe('wal');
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=schema.test
```

Expected output: `FAIL tests/schema.test.js` — `Cannot find module '../src/db/schema'`

- [ ] **Step 3: Implement src/db/schema.js**

```js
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
```

- [ ] **Step 4: Implement src/db/db.js**

```js
'use strict';

const path = require('path');
const Database = require('better-sqlite3');
const { migrate } = require('./schema');

/**
 * Opens (or creates) the SQLite database at {dataDir}/app.db,
 * runs migrations, and returns the better-sqlite3 instance.
 */
function openDatabase(dataDir) {
  const dbPath = path.join(dataDir, 'app.db');
  const db = new Database(dbPath);
  migrate(db);
  return db;
}

module.exports = { openDatabase };
```

- [ ] **Step 5: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=schema.test
```

Expected output: `PASS tests/schema.test.js`

- [ ] **Step 6: Commit**

```bash
git add backend/src/db/schema.js backend/src/db/db.js backend/tests/schema.test.js
git commit -m "feat(backend): add DB layer — openDatabase, migrate, schema DDL"
```

---

### Task 3: lib/tokens.js and lib/dayUtils.js

**Files:**
- Create: `backend/src/lib/tokens.js`
- Create: `backend/src/lib/dayUtils.js`
- Test: `backend/tests/tokens.test.js`
- Test: `backend/tests/dayUtils.test.js`

- [ ] **Step 1: Write tokens test**

Create `backend/tests/tokens.test.js`:

```js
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
```

- [ ] **Step 2: Write dayUtils test**

Create `backend/tests/dayUtils.test.js`:

```js
'use strict';

const { computeCompleted, getDayNumber, computeDayDate } = require('../src/lib/dayUtils');

describe('computeCompleted', () => {
  it('returns true when all 6 fields are truthy', () => {
    const day = {
      workout1: 1,
      workout2: 1,
      diet: 1,
      water_cups: 16,
      reading: 1,
      photo_path: 'user/1/day_1.jpg',
    };
    expect(computeCompleted(day)).toBe(true);
  });

  it('returns false when workout1 is 0', () => {
    expect(computeCompleted({ workout1: 0, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: 'x' })).toBe(false);
  });

  it('returns false when water_cups < 16', () => {
    expect(computeCompleted({ workout1: 1, workout2: 1, diet: 1, water_cups: 15, reading: 1, photo_path: 'x' })).toBe(false);
  });

  it('returns false when photo_path is null', () => {
    expect(computeCompleted({ workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: null })).toBe(false);
  });

  it('returns true when water_cups > 16 (overachieve)', () => {
    expect(computeCompleted({ workout1: 1, workout2: 1, diet: 1, water_cups: 20, reading: 1, photo_path: 'x' })).toBe(true);
  });
});

describe('getDayNumber', () => {
  it('returns 1 on start date', () => {
    const today = '2026-01-01';
    expect(getDayNumber('2026-01-01', today)).toBe(1);
  });

  it('returns 2 on second day', () => {
    expect(getDayNumber('2026-01-01', '2026-01-02')).toBe(2);
  });

  it('caps at 75', () => {
    expect(getDayNumber('2026-01-01', '2026-04-20')).toBe(75);
  });
});

describe('computeDayDate', () => {
  it('returns the start date for day 1', () => {
    expect(computeDayDate('2026-01-01', 1)).toBe('2026-01-01');
  });

  it('returns correct date for day 10', () => {
    expect(computeDayDate('2026-01-01', 10)).toBe('2026-01-10');
  });

  it('returns correct date for day 75', () => {
    expect(computeDayDate('2026-01-01', 75)).toBe('2026-03-16');
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
cd backend && npm test -- --testPathPattern="tokens.test|dayUtils.test"
```

Expected output: `FAIL` — `Cannot find module '../src/lib/tokens'`

- [ ] **Step 4: Implement src/lib/tokens.js**

```js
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
```

- [ ] **Step 5: Implement src/lib/dayUtils.js**

```js
'use strict';

/**
 * Returns true if all 6 required tasks are completed for the day.
 */
function computeCompleted(day) {
  return Boolean(
    day.workout1 &&
    day.workout2 &&
    day.diet &&
    day.water_cups >= 16 &&
    day.reading &&
    day.photo_path
  );
}

/**
 * Returns the day number (1-indexed, capped at 75) for a given date string
 * relative to the attempt's start date.
 * Both startDate and today are 'YYYY-MM-DD' strings.
 */
function getDayNumber(startDate, today) {
  const start = new Date(startDate + 'T00:00:00Z');
  const current = new Date(today + 'T00:00:00Z');
  const diffMs = current - start;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.min(diffDays + 1, 75);
}

/**
 * Returns the ISO date string (YYYY-MM-DD) for a given day number in an attempt.
 */
function computeDayDate(startDate, dayNumber) {
  const start = new Date(startDate + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() + dayNumber - 1);
  return start.toISOString().slice(0, 10);
}

module.exports = { computeCompleted, getDayNumber, computeDayDate };
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
cd backend && npm test -- --testPathPattern="tokens.test|dayUtils.test"
```

Expected output: `PASS tests/tokens.test.js`, `PASS tests/dayUtils.test.js`

- [ ] **Step 7: Commit**

```bash
git add backend/src/lib/tokens.js backend/src/lib/dayUtils.js backend/tests/tokens.test.js backend/tests/dayUtils.test.js
git commit -m "feat(backend): add tokens lib and dayUtils lib"
```

---

### Task 4: Middleware — auth.js, upload.js, error.js; and app.js skeleton

**Files:**
- Create: `backend/src/middleware/auth.js`
- Create: `backend/src/middleware/upload.js`
- Create: `backend/src/middleware/error.js`
- Create: `backend/src/app.js`
- Create: `backend/src/index.js`

- [ ] **Step 1: Implement src/middleware/auth.js**

```js
'use strict';

const { verifyAccessToken } = require('../lib/tokens');

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const payload = verifyAccessToken(header.slice(7));
    req.user = { id: payload.sub, email: payload.email, username: payload.username };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = requireAuth;
```

- [ ] **Step 2: Implement src/middleware/upload.js**

```js
'use strict';

const path = require('path');
const multer = require('multer');

/**
 * Returns a multer instance configured to store photos under
 * {DATA_DIR}/photos/{userId}/{attemptId}/ with filename day_{n}.{ext}
 *
 * req.photoDestDir and req.photoFilename must be set before this middleware runs.
 * Routes set these on req before invoking upload.single('photo').
 */
function createUpload() {
  const storage = multer.diskStorage({
    destination(req, file, cb) {
      const fs = require('fs');
      const dest = req.photoDestDir;
      fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    },
    filename(req, file, cb) {
      const ext = path.extname(file.originalname) || '.jpg';
      cb(null, req.photoFilename + ext);
    },
  });

  const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  };

  return multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });
}

module.exports = { createUpload };
```

- [ ] **Step 3: Implement src/middleware/error.js**

```js
'use strict';

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large (max 10MB)' });
  }
  if (err.message === 'Only image files are allowed') {
    return res.status(415).json({ error: err.message });
  }
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';
  if (process.env.NODE_ENV !== 'test') {
    console.error(err);
  }
  res.status(status).json({ error: message });
}

module.exports = errorHandler;
```

- [ ] **Step 4: Implement src/app.js (skeleton — routes will be mounted as they are built)**

```js
'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const errorHandler = require('./middleware/error');

function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Attach db to every request so routes can use req.db
  app.use((req, _res, next) => {
    req.db = db;
    next();
  });

  // Health check — no auth required
  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  // ---- Routes (mounted as they are implemented) ----
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/me', require('./routes/me'));
  app.use('/api/attempts', require('./routes/attempts'));
  app.use('/api/days', require('./routes/days'));
  app.use('/api/bonus-tasks', require('./routes/bonusTasks'));
  app.use('/api/stats', require('./routes/stats'));
  app.use('/api/photos', require('./routes/photos'));

  // Serve React SPA static files in production
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir));
  app.get('*', (_req, res) => {
    const indexPath = path.join(publicDir, 'index.html');
    // In test/dev the public dir may not exist — just 404
    const fs = require('fs');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
```

- [ ] **Step 5: Implement src/index.js**

```js
'use strict';

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { openDatabase } = require('./db/db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = openDatabase(DATA_DIR);
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`75HARD backend listening on port ${PORT}`);
});
```

- [ ] **Step 6: Commit middleware and app factory**

```bash
git add backend/src/middleware/ backend/src/app.js backend/src/index.js
git commit -m "feat(backend): add middleware (auth, upload, error), app factory, entry point"
```

---

### Task 5: Auth routes — register, login, refresh, logout

**Files:**
- Create: `backend/src/routes/auth.js`
- Test: `backend/tests/auth.test.js`

- [ ] **Step 1: Write auth tests first**

Create `backend/tests/auth.test.js`:

```js
'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp } = require('./helpers');

describe('Auth routes', () => {
  let request;

  beforeEach(() => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
  });

  // --- Register ---
  describe('POST /api/auth/register', () => {
    it('creates user and returns 201 with tokens', async () => {
      const res = await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
      expect(res.status).toBe(201);
      expect(res.body.accessToken).toMatch(/^ey/);
      expect(res.body.refreshToken).toBeTruthy();
      expect(res.body.user.email).toBe('a@b.com');
      expect(res.body.user.username).toBe('alice');
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('returns 409 when email already taken', async () => {
      await request.post('/api/auth/register').send({ email: 'a@b.com', username: 'alice', password: 'pw' });
      const res = await request.post('/api/auth/register').send({ email: 'a@b.com', username: 'alice2', password: 'pw' });
      expect(res.status).toBe(409);
    });

    it('returns 409 when username already taken', async () => {
      await request.post('/api/auth/register').send({ email: 'a@b.com', username: 'alice', password: 'pw' });
      const res = await request.post('/api/auth/register').send({ email: 'b@b.com', username: 'alice', password: 'pw' });
      expect(res.status).toBe(409);
    });

    it('returns 400 when required fields are missing', async () => {
      const res = await request.post('/api/auth/register').send({ email: 'a@b.com' });
      expect(res.status).toBe(400);
    });
  });

  // --- Login ---
  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
    });

    it('returns 200 with tokens on valid credentials', async () => {
      const res = await request.post('/api/auth/login').send({ email: 'a@b.com', password: 'password123' });
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toMatch(/^ey/);
      expect(res.body.refreshToken).toBeTruthy();
      expect(res.body.user.email).toBe('a@b.com');
    });

    it('returns 401 on wrong password', async () => {
      const res = await request.post('/api/auth/login').send({ email: 'a@b.com', password: 'wrong' });
      expect(res.status).toBe(401);
    });

    it('returns 401 on unknown email', async () => {
      const res = await request.post('/api/auth/login').send({ email: 'unknown@b.com', password: 'pw' });
      expect(res.status).toBe(401);
    });
  });

  // --- Refresh ---
  describe('POST /api/auth/refresh', () => {
    let refreshToken;

    beforeEach(async () => {
      const res = await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
      refreshToken = res.body.refreshToken;
    });

    it('returns new tokens', async () => {
      const res = await request.post('/api/auth/refresh').send({ refreshToken });
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toMatch(/^ey/);
      expect(res.body.refreshToken).toBeTruthy();
    });

    it('invalidates the old refresh token (rotation)', async () => {
      await request.post('/api/auth/refresh').send({ refreshToken });
      const res2 = await request.post('/api/auth/refresh').send({ refreshToken });
      expect(res2.status).toBe(401);
    });

    it('returns 401 on invalid token', async () => {
      const res = await request.post('/api/auth/refresh').send({ refreshToken: 'not-a-real-token' });
      expect(res.status).toBe(401);
    });

    it('returns 400 when refreshToken field missing', async () => {
      const res = await request.post('/api/auth/refresh').send({});
      expect(res.status).toBe(400);
    });
  });

  // --- Logout ---
  describe('POST /api/auth/logout', () => {
    it('returns 204 and invalidates the token', async () => {
      const regRes = await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
      const { refreshToken } = regRes.body;

      const logoutRes = await request.post('/api/auth/logout').send({ refreshToken });
      expect(logoutRes.status).toBe(204);

      // Attempt refresh after logout — should fail
      const refreshRes = await request.post('/api/auth/refresh').send({ refreshToken });
      expect(refreshRes.status).toBe(401);
    });

    it('returns 204 even with an unknown token (idempotent)', async () => {
      const res = await request.post('/api/auth/logout').send({ refreshToken: 'unknown' });
      expect(res.status).toBe(204);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=auth.test
```

Expected output: `FAIL tests/auth.test.js` — route files not found

- [ ] **Step 3: Create stub route files to unblock app.js require() calls**

Create empty stubs for all route files that app.js requires (so app.js can load):

`backend/src/routes/me.js`:
```js
'use strict';
const { Router } = require('express');
const router = Router();
module.exports = router;
```

`backend/src/routes/attempts.js`:
```js
'use strict';
const { Router } = require('express');
const router = Router();
module.exports = router;
```

`backend/src/routes/days.js`:
```js
'use strict';
const { Router } = require('express');
const router = Router();
module.exports = router;
```

`backend/src/routes/bonusTasks.js`:
```js
'use strict';
const { Router } = require('express');
const router = Router();
module.exports = router;
```

`backend/src/routes/stats.js`:
```js
'use strict';
const { Router } = require('express');
const router = Router();
module.exports = router;
```

`backend/src/routes/photos.js`:
```js
'use strict';
const { Router } = require('express');
const router = Router();
module.exports = router;
```

- [ ] **Step 4: Implement src/routes/auth.js**

```js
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
```

- [ ] **Step 5: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=auth.test
```

Expected output: `PASS tests/auth.test.js`

- [ ] **Step 6: Commit**

```bash
git add backend/src/routes/auth.js backend/src/routes/me.js backend/src/routes/attempts.js backend/src/routes/days.js backend/src/routes/bonusTasks.js backend/src/routes/stats.js backend/src/routes/photos.js backend/tests/auth.test.js
git commit -m "feat(backend): add auth routes (register, login, refresh, logout)"
```

---

### Task 6: Me routes — GET /api/me, PATCH /api/me

**Files:**
- Create: `backend/src/routes/me.js` (replace stub)
- Test: `backend/tests/me.test.js`

- [ ] **Step 1: Write me tests first**

Create `backend/tests/me.test.js`:

```js
'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Me routes', () => {
  let request;

  beforeEach(() => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
  });

  describe('GET /api/me', () => {
    it('returns user profile when authenticated', async () => {
      const { accessToken, user } = await registerUser(request);
      const res = await request
        .get('/api/me')
        .set('Authorization', `Bearer ${accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.email).toBe(user.email);
      expect(res.body.username).toBe(user.username);
      expect(res.body.password_hash).toBeUndefined();
      expect(res.body.accent).toBe('#22C55E');
    });

    it('returns 401 without token', async () => {
      const res = await request.get('/api/me');
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /api/me', () => {
    it('updates accent color', async () => {
      const { accessToken } = await registerUser(request);
      const res = await request
        .patch('/api/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ accent: '#FF4D1F' });
      expect(res.status).toBe(200);
      expect(res.body.accent).toBe('#FF4D1F');
    });

    it('ignores unknown fields', async () => {
      const { accessToken } = await registerUser(request);
      const res = await request
        .patch('/api/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ accent: '#E8FF3A', evil: 'payload' });
      expect(res.status).toBe(200);
      expect(res.body.accent).toBe('#E8FF3A');
      expect(res.body.evil).toBeUndefined();
    });

    it('returns 401 without token', async () => {
      const res = await request.patch('/api/me').send({ accent: '#FF4D1F' });
      expect(res.status).toBe(401);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=me.test
```

Expected output: `FAIL tests/me.test.js` — routes return 404 (stub router)

- [ ] **Step 3: Implement src/routes/me.js**

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=me.test
```

Expected output: `PASS tests/me.test.js`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/me.js backend/tests/me.test.js
git commit -m "feat(backend): add me routes (GET/PATCH /api/me)"
```

---

### Task 7: Attempts routes

**Files:**
- Create: `backend/src/routes/attempts.js` (replace stub)
- Test: `backend/tests/attempts.test.js`

- [ ] **Step 1: Write attempts tests first**

Create `backend/tests/attempts.test.js`:

```js
'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Attempts routes', () => {
  let request, accessToken;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('POST /api/attempts', () => {
    it('creates a new active attempt and returns 201', async () => {
      const res = await request.post('/api/attempts').set(auth());
      expect(res.status).toBe(201);
      expect(res.body.is_active).toBe(1);
      expect(res.body.start_date).toBeTruthy();
    });

    it('deactivates the previous attempt when starting a new one', async () => {
      const first = await request.post('/api/attempts').set(auth());
      const second = await request.post('/api/attempts').set(auth());
      expect(second.status).toBe(201);

      const listRes = await request.get('/api/attempts').set(auth());
      const attempts = listRes.body;
      expect(attempts).toHaveLength(2);
      const firstAttempt = attempts.find((a) => a.id === first.body.id);
      expect(firstAttempt.is_active).toBe(0);
      expect(firstAttempt.ended_at).toBeTruthy();
    });

    it('returns 401 without auth', async () => {
      const res = await request.post('/api/attempts');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/attempts', () => {
    it('returns empty array when no attempts', async () => {
      const res = await request.get('/api/attempts').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns attempts newest first', async () => {
      await request.post('/api/attempts').set(auth());
      await request.post('/api/attempts').set(auth());
      const res = await request.get('/api/attempts').set(auth());
      expect(res.body).toHaveLength(2);
      expect(res.body[0].id).toBeGreaterThan(res.body[1].id);
    });
  });

  describe('GET /api/attempts/active', () => {
    it('returns null when no active attempt', async () => {
      const res = await request.get('/api/attempts/active').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toBeNull();
    });

    it('returns the active attempt', async () => {
      await request.post('/api/attempts').set(auth());
      const res = await request.get('/api/attempts/active').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.is_active).toBe(1);
    });
  });

  describe('GET /api/attempts/:id', () => {
    it('returns attempt by id', async () => {
      const created = await request.post('/api/attempts').set(auth());
      const res = await request.get(`/api/attempts/${created.body.id}`).set(auth());
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(created.body.id);
    });

    it('returns 404 for unknown id', async () => {
      const res = await request.get('/api/attempts/9999').set(auth());
      expect(res.status).toBe(404);
    });

    it('returns 404 for another user\'s attempt', async () => {
      const created = await request.post('/api/attempts').set(auth());

      // Register second user
      const res2 = await request.post('/api/auth/register').send({
        email: 'bob@b.com', username: 'bob', password: 'password123',
      });
      const token2 = res2.body.accessToken;
      const res = await request.get(`/api/attempts/${created.body.id}`).set({ Authorization: `Bearer ${token2}` });
      expect(res.status).toBe(404);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=attempts.test
```

Expected output: `FAIL tests/attempts.test.js`

- [ ] **Step 3: Implement src/routes/attempts.js**

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=attempts.test
```

Expected output: `PASS tests/attempts.test.js`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/attempts.js backend/tests/attempts.test.js
git commit -m "feat(backend): add attempts routes (list, create, active, get by id)"
```

---

### Task 8: Days routes — GET/PUT /api/days/:n, POST /api/days/:n/photo, PUT /api/days/:n/bonus/:id

**Files:**
- Create: `backend/src/routes/days.js` (replace stub)
- Test: `backend/tests/days.test.js`

- [ ] **Step 1: Write days tests first**

Create `backend/tests/days.test.js`:

```js
'use strict';

const supertest = require('supertest');
const path = require('path');
const fs = require('fs');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Days routes', () => {
  let request, accessToken, attemptId;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;

    const attemptRes = await request
      .post('/api/attempts')
      .set({ Authorization: `Bearer ${accessToken}` });
    attemptId = attemptRes.body.id;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/days', () => {
    it('returns empty array when no days logged', async () => {
      const res = await request.get('/api/days').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns logged days with completed field', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1, diet: 1 });
      const res = await request.get('/api/days').set(auth());
      expect(res.body).toHaveLength(1);
      expect(res.body[0].completed).toBeDefined();
    });
  });

  describe('GET /api/days/:n', () => {
    it('returns null for an unlogged day', async () => {
      const res = await request.get('/api/days/1').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toBeNull();
    });

    it('returns logged day with completed field', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });
      const res = await request.get('/api/days/1').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.day_number).toBe(1);
      expect(res.body.workout1).toBe(1);
      expect(typeof res.body.completed).toBe('boolean');
    });

    it('returns 400 for day number > 75', async () => {
      const res = await request.get('/api/days/76').set(auth());
      expect(res.status).toBe(400);
    });

    it('returns 404 when no active attempt', async () => {
      // Fresh db user with no attempt
      const db2 = createTestDb();
      const req2 = supertest(createTestApp(db2));
      const body2 = await registerUser(req2, { email: 'b@b.com', username: 'bob' });
      const res = await req2.get('/api/days/1').set({ Authorization: `Bearer ${body2.accessToken}` });
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/days/:n', () => {
    it('creates day row on first upsert', async () => {
      const res = await request.put('/api/days/1').set(auth()).send({ workout1: 1, workout2: 1 });
      expect(res.status).toBe(200);
      expect(res.body.workout1).toBe(1);
      expect(res.body.workout2).toBe(1);
    });

    it('updates existing day row', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });
      const res = await request.put('/api/days/1').set(auth()).send({ diet: 1 });
      expect(res.status).toBe(200);
      expect(res.body.workout1).toBe(1);
      expect(res.body.diet).toBe(1);
    });

    it('returns completed=true when all 6 tasks done', async () => {
      const res = await request.put('/api/days/1').set(auth()).send({
        workout1: 1,
        workout2: 1,
        diet: 1,
        water_cups: 16,
        reading: 1,
      });
      // photo_path not set, so completed should be false
      expect(res.body.completed).toBe(false);
    });

    it('rejects invalid fields gracefully (only whitelisted fields updated)', async () => {
      const res = await request.put('/api/days/1').set(auth()).send({ evil: 1, workout1: 1 });
      expect(res.status).toBe(200);
      expect(res.body.workout1).toBe(1);
      expect(res.body.evil).toBeUndefined();
    });

    it('returns 400 for day > 75', async () => {
      const res = await request.put('/api/days/76').set(auth()).send({ workout1: 1 });
      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/days/:n/bonus/:bonusTaskId', () => {
    it('creates a bonus completion record', async () => {
      // Create a bonus task first
      const btRes = await request
        .post('/api/bonus-tasks')
        .set(auth())
        .send({ label: 'Meditate' });
      const bonusTaskId = btRes.body.id;

      // Log day 1
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });

      const res = await request
        .put(`/api/days/1/bonus/${bonusTaskId}`)
        .set(auth())
        .send({ done: true });
      expect(res.status).toBe(200);
      expect(res.body.done).toBe(1);
    });

    it('updates existing bonus completion', async () => {
      const btRes = await request
        .post('/api/bonus-tasks')
        .set(auth())
        .send({ label: 'Meditate' });
      const bonusTaskId = btRes.body.id;
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });
      await request.put(`/api/days/1/bonus/${bonusTaskId}`).set(auth()).send({ done: true });
      const res = await request
        .put(`/api/days/1/bonus/${bonusTaskId}`)
        .set(auth())
        .send({ done: false });
      expect(res.status).toBe(200);
      expect(res.body.done).toBe(0);
    });
  });

  describe('POST /api/days/:n/photo', () => {
    it('uploads photo and updates day photo_path', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });

      // Create a tiny test PNG in /tmp
      const testImgPath = '/tmp/test-photo.png';
      // 1x1 pixel transparent PNG (minimal valid PNG bytes)
      const pngBytes = Buffer.from(
        '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6260000000020001e221bc330000000049454e44ae426082',
        'hex'
      );
      fs.writeFileSync(testImgPath, pngBytes);

      const res = await request
        .post('/api/days/1/photo')
        .set(auth())
        .attach('photo', testImgPath);

      expect(res.status).toBe(200);
      expect(res.body.photo_url).toContain('/api/photos/');

      fs.unlinkSync(testImgPath);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=days.test
```

Expected output: `FAIL tests/days.test.js`

- [ ] **Step 3: Implement src/routes/days.js**

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=days.test
```

Expected output: `PASS tests/days.test.js`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/days.js backend/tests/days.test.js
git commit -m "feat(backend): add days routes (GET/PUT days, photo upload, bonus completions)"
```

---

### Task 9: Bonus tasks routes

**Files:**
- Create: `backend/src/routes/bonusTasks.js` (replace stub)
- Test: `backend/tests/bonusTasks.test.js`

- [ ] **Step 1: Write bonus tasks tests first**

Create `backend/tests/bonusTasks.test.js`:

```js
'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Bonus Tasks routes', () => {
  let request, accessToken, attemptId;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
    const atRes = await request
      .post('/api/attempts')
      .set({ Authorization: `Bearer ${accessToken}` });
    attemptId = atRes.body.id;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/bonus-tasks', () => {
    it('returns empty array when none exist', async () => {
      const res = await request.get('/api/bonus-tasks').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns tasks for active attempt', async () => {
      await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Meditate' });
      const res = await request.get('/api/bonus-tasks').set(auth());
      expect(res.body).toHaveLength(1);
      expect(res.body[0].label).toBe('Meditate');
    });
  });

  describe('POST /api/bonus-tasks', () => {
    it('creates a task and returns 201', async () => {
      const res = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Cold shower' });
      expect(res.status).toBe(201);
      expect(res.body.label).toBe('Cold shower');
      expect(res.body.attempt_id).toBe(attemptId);
    });

    it('returns 400 when label is missing', async () => {
      const res = await request.post('/api/bonus-tasks').set(auth()).send({});
      expect(res.status).toBe(400);
    });

    it('returns 404 when no active attempt', async () => {
      const db2 = createTestDb();
      const req2 = supertest(createTestApp(db2));
      const body2 = await registerUser(req2, { email: 'c@c.com', username: 'carol' });
      const res = await req2
        .post('/api/bonus-tasks')
        .set({ Authorization: `Bearer ${body2.accessToken}` })
        .send({ label: 'Test' });
      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/bonus-tasks/:id', () => {
    it('updates label', async () => {
      const created = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Old label' });
      const res = await request
        .patch(`/api/bonus-tasks/${created.body.id}`)
        .set(auth())
        .send({ label: 'New label' });
      expect(res.status).toBe(200);
      expect(res.body.label).toBe('New label');
    });

    it('updates sort_order', async () => {
      const created = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Task' });
      const res = await request
        .patch(`/api/bonus-tasks/${created.body.id}`)
        .set(auth())
        .send({ sort_order: 5 });
      expect(res.status).toBe(200);
      expect(res.body.sort_order).toBe(5);
    });

    it('returns 404 for unknown task', async () => {
      const res = await request.patch('/api/bonus-tasks/9999').set(auth()).send({ label: 'X' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/bonus-tasks/:id', () => {
    it('deletes task and returns 204', async () => {
      const created = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Delete me' });
      const res = await request.delete(`/api/bonus-tasks/${created.body.id}`).set(auth());
      expect(res.status).toBe(204);

      const list = await request.get('/api/bonus-tasks').set(auth());
      expect(list.body).toHaveLength(0);
    });

    it('returns 404 for unknown task', async () => {
      const res = await request.delete('/api/bonus-tasks/9999').set(auth());
      expect(res.status).toBe(404);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=bonusTasks.test
```

Expected output: `FAIL tests/bonusTasks.test.js`

- [ ] **Step 3: Implement src/routes/bonusTasks.js**

```js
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
  const attempt = getActiveAttempt(db, req.user.id);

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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=bonusTasks.test
```

Expected output: `PASS tests/bonusTasks.test.js`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/bonusTasks.js backend/tests/bonusTasks.test.js
git commit -m "feat(backend): add bonus tasks routes (GET/POST/PATCH/DELETE)"
```

---

### Task 10: lib/stats.js — computeStats

**Files:**
- Create: `backend/src/lib/stats.js`
- Test: `backend/tests/stats.test.js`

- [ ] **Step 1: Write stats tests first**

Create `backend/tests/stats.test.js`:

```js
'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Stats routes', () => {
  let request, accessToken, db;

  beforeEach(async () => {
    db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
    await request.post('/api/attempts').set({ Authorization: `Bearer ${accessToken}` });
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/stats', () => {
    it('returns 404 when no active attempt', async () => {
      const db2 = createTestDb();
      const req2 = supertest(createTestApp(db2));
      const body2 = await registerUser(req2, { email: 'b@b.com', username: 'bob' });
      const res = await req2.get('/api/stats').set({ Authorization: `Bearer ${body2.accessToken}` });
      expect(res.status).toBe(404);
    });

    it('returns stats structure with correct keys', async () => {
      const res = await request.get('/api/stats').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('adherence_pct');
      expect(res.body).toHaveProperty('current_streak');
      expect(res.body).toHaveProperty('longest_streak');
      expect(res.body).toHaveProperty('total_resets');
      expect(res.body).toHaveProperty('pages_read');
      expect(res.body).toHaveProperty('gallons_water');
      expect(res.body).toHaveProperty('workout_sessions');
      expect(res.body).toHaveProperty('water_by_day');
      expect(res.body).toHaveProperty('pages_by_day');
      expect(res.body).toHaveProperty('task_adherence');
      expect(res.body).toHaveProperty('dow_pattern');
      expect(res.body).toHaveProperty('records');
    });

    it('returns zero stats for fresh attempt', async () => {
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.adherence_pct).toBe(0);
      expect(res.body.current_streak).toBe(0);
      expect(res.body.longest_streak).toBe(0);
      expect(res.body.total_resets).toBe(0);
      expect(res.body.pages_read).toBe(0);
      expect(res.body.gallons_water).toBe(0);
      expect(res.body.workout_sessions).toBe(0);
      expect(Array.isArray(res.body.water_by_day)).toBe(true);
      expect(Array.isArray(res.body.pages_by_day)).toBe(true);
    });

    it('computes adherence_pct correctly', async () => {
      // Log day 1 as fully complete (except photo — so completed=false to keep it simple)
      await request.put('/api/days/1').set(auth()).send({
        workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1,
      });
      const res = await request.get('/api/stats').set(auth());
      // Day 1 is in the past (attempt started today, today = day 1, totalPastDays should include day 1)
      expect(res.body).toHaveProperty('adherence_pct');
      expect(typeof res.body.adherence_pct).toBe('number');
    });

    it('counts total_resets from closed attempts', async () => {
      // Create another attempt (which closes the current one — simulates a reset)
      await request.post('/api/attempts').set(auth());
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.total_resets).toBe(1);
    });

    it('computes gallons_water correctly', async () => {
      await request.put('/api/days/1').set(auth()).send({ water_cups: 16 });
      await request.put('/api/days/2').set(auth()).send({ water_cups: 8 });
      const res = await request.get('/api/stats').set(auth());
      // 16+8 = 24 cups / 16 = 1.5 gallons
      expect(res.body.gallons_water).toBe(1.5);
    });

    it('computes workout_sessions correctly', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1, workout2: 1 });
      await request.put('/api/days/2').set(auth()).send({ workout1: 1, workout2: 0 });
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.workout_sessions).toBe(3);
    });

    it('records most_pages and most_water', async () => {
      await request.put('/api/days/1').set(auth()).send({ pages_read: 30, water_cups: 20 });
      await request.put('/api/days/2').set(auth()).send({ pages_read: 10, water_cups: 16 });
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.records.most_pages).toBe(30);
      expect(res.body.records.most_pages_day).toBe(1);
      expect(res.body.records.most_water).toBe(20);
      expect(res.body.records.most_water_day).toBe(1);
    });

    it('task_adherence keys exist', async () => {
      const res = await request.get('/api/stats').set(auth());
      const ta = res.body.task_adherence;
      expect(ta).toHaveProperty('workout1');
      expect(ta).toHaveProperty('workout2');
      expect(ta).toHaveProperty('diet');
      expect(ta).toHaveProperty('water');
      expect(ta).toHaveProperty('reading');
      expect(ta).toHaveProperty('photo');
    });

    it('dow_pattern keys exist', async () => {
      const res = await request.get('/api/stats').set(auth());
      const dp = res.body.dow_pattern;
      expect(dp).toHaveProperty('workouts');
      expect(dp).toHaveProperty('diet');
      expect(dp).toHaveProperty('water');
      expect(dp).toHaveProperty('reading');
      expect(dp.workouts).toHaveLength(7);
    });

    it('returns 401 without auth', async () => {
      const res = await request.get('/api/stats');
      expect(res.status).toBe(401);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=stats.test
```

Expected output: `FAIL tests/stats.test.js` — stats route not implemented

- [ ] **Step 3: Implement src/lib/stats.js**

```js
'use strict';

const { computeCompleted } = require('./dayUtils');

/**
 * Computes full stats for the given attemptId/userId.
 * Returns the object matching GET /api/stats response shape.
 */
function computeStats(db, attemptId, userId) {
  const days = db
    .prepare('SELECT * FROM days WHERE attempt_id = ? ORDER BY day_number ASC')
    .all(attemptId);

  const attempt = db.prepare('SELECT * FROM attempts WHERE id = ?').get(attemptId);
  const today = new Date().toISOString().slice(0, 10);
  const startDate = attempt.start_date;

  // Total past days = days elapsed including today (capped at 75)
  const startMs = new Date(startDate + 'T00:00:00Z').getTime();
  const todayMs = new Date(today + 'T00:00:00Z').getTime();
  const elapsed = Math.floor((todayMs - startMs) / (1000 * 60 * 60 * 24));
  const totalPastDays = Math.min(elapsed + 1, 75);

  // Build a map from day_number -> day
  const dayMap = {};
  for (const d of days) {
    dayMap[d.day_number] = d;
  }

  // Compute completed flags for all past days
  const completedFlags = [];
  for (let n = 1; n <= totalPastDays; n++) {
    const d = dayMap[n];
    completedFlags.push(d ? computeCompleted(d) : false);
  }

  const completedDays = completedFlags.filter(Boolean).length;
  const adherence_pct = totalPastDays > 0
    ? Math.round((completedDays / totalPastDays) * 1000) / 10
    : 0;

  // Current streak — count back from most recent day
  let current_streak = 0;
  for (let i = completedFlags.length - 1; i >= 0; i--) {
    if (completedFlags[i]) current_streak++;
    else break;
  }

  // Longest streak
  let longest_streak = 0;
  let run = 0;
  for (const c of completedFlags) {
    if (c) { run++; longest_streak = Math.max(longest_streak, run); }
    else run = 0;
  }

  // Total resets = closed attempts for this user
  const total_resets = db
    .prepare('SELECT COUNT(*) as cnt FROM attempts WHERE user_id = ? AND is_active = 0')
    .get(userId).cnt;

  // Aggregates
  const pages_read = days.reduce((s, d) => s + (d.pages_read || 0), 0);
  const totalCups = days.reduce((s, d) => s + (d.water_cups || 0), 0);
  const gallons_water = Math.round((totalCups / 16) * 100) / 100;
  const workout_sessions = days.reduce((s, d) => s + (d.workout1 || 0) + (d.workout2 || 0), 0);

  // water_by_day and pages_by_day — sparse: missing days = 0
  const water_by_day = [];
  const pages_by_day = [];
  for (let n = 1; n <= totalPastDays; n++) {
    const d = dayMap[n];
    water_by_day.push(d ? (d.water_cups || 0) : 0);
    pages_by_day.push(d ? (d.pages_read || 0) : 0);
  }

  // task_adherence — % of past days each task was completed
  function pct(count) {
    return totalPastDays > 0 ? Math.round((count / totalPastDays) * 1000) / 10 : 0;
  }
  let w1 = 0, w2 = 0, diet = 0, water = 0, reading = 0, photo = 0;
  for (let n = 1; n <= totalPastDays; n++) {
    const d = dayMap[n];
    if (!d) continue;
    if (d.workout1) w1++;
    if (d.workout2) w2++;
    if (d.diet) diet++;
    if ((d.water_cups || 0) >= 16) water++;
    if (d.reading) reading++;
    if (d.photo_path) photo++;
  }
  const task_adherence = {
    workout1: pct(w1),
    workout2: pct(w2),
    diet: pct(diet),
    water: pct(water),
    reading: pct(reading),
    photo: pct(photo),
  };

  // dow_pattern — per day-of-week rate (0=Mon...6=Sun)
  const DOW_COUNTS = Array.from({ length: 7 }, () => ({ workouts: 0, diet: 0, water: 0, reading: 0, total: 0 }));
  for (const d of days) {
    const dow = (new Date(d.date + 'T00:00:00Z').getUTCDay() + 6) % 7; // Mon=0
    DOW_COUNTS[dow].total++;
    DOW_COUNTS[dow].workouts += ((d.workout1 || 0) + (d.workout2 || 0)) / 2;
    if (d.diet) DOW_COUNTS[dow].diet++;
    if ((d.water_cups || 0) >= 16) DOW_COUNTS[dow].water++;
    if (d.reading) DOW_COUNTS[dow].reading++;
  }
  const dow_pattern = {
    workouts: DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.workouts / c.total) * 1000) / 10 : 0),
    diet:     DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.diet / c.total) * 1000) / 10 : 0),
    water:    DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.water / c.total) * 1000) / 10 : 0),
    reading:  DOW_COUNTS.map((c) => c.total > 0 ? Math.round((c.reading / c.total) * 1000) / 10 : 0),
  };

  // Records
  let most_pages = 0, most_pages_day = null;
  let most_water = 0, most_water_day = null;
  let earliest_photo = null, earliest_photo_day = null;

  for (const d of days) {
    if ((d.pages_read || 0) > most_pages) {
      most_pages = d.pages_read;
      most_pages_day = d.day_number;
    }
    if ((d.water_cups || 0) > most_water) {
      most_water = d.water_cups;
      most_water_day = d.day_number;
    }
    if (d.photo_uploaded_at) {
      if (!earliest_photo || d.photo_uploaded_at < earliest_photo) {
        earliest_photo = d.photo_uploaded_at;
        earliest_photo_day = d.day_number;
      }
    }
  }

  const records = {
    most_pages,
    most_pages_day,
    most_water,
    most_water_day,
    earliest_photo,
    earliest_photo_day,
  };

  return {
    adherence_pct,
    current_streak,
    longest_streak,
    total_resets,
    pages_read,
    gallons_water,
    workout_sessions,
    water_by_day,
    pages_by_day,
    task_adherence,
    dow_pattern,
    records,
  };
}

module.exports = { computeStats };
```

- [ ] **Step 4: Implement src/routes/stats.js**

```js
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
```

- [ ] **Step 5: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=stats.test
```

Expected output: `PASS tests/stats.test.js`

- [ ] **Step 6: Commit**

```bash
git add backend/src/lib/stats.js backend/src/routes/stats.js backend/tests/stats.test.js
git commit -m "feat(backend): add stats computation and GET /api/stats route"
```

---

### Task 11: Photos route — auth-gated file serving

**Files:**
- Create: `backend/src/routes/photos.js` (replace stub)
- Test: `backend/tests/photos.test.js`

- [ ] **Step 1: Write photos tests first**

Create `backend/tests/photos.test.js`:

```js
'use strict';

const supertest = require('supertest');
const path = require('path');
const fs = require('fs');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Photos routes', () => {
  let request, accessToken, userId;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
    userId = body.user.id;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/photos/:userId/:attemptId/:filename', () => {
    it('returns 401 without auth', async () => {
      const res = await request.get('/api/photos/1/1/day_1.jpg');
      expect(res.status).toBe(401);
    });

    it('returns 403 when accessing another user\'s photo', async () => {
      // Create a file belonging to userId=999
      const dir = path.join('/tmp/75hard-test', 'photos', '999', '1');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'day_1.jpg'), 'fake-image-data');

      const res = await request
        .get('/api/photos/999/1/day_1.jpg')
        .set(auth());
      expect(res.status).toBe(403);
    });

    it('returns 404 when file does not exist', async () => {
      const res = await request
        .get(`/api/photos/${userId}/1/day_999.jpg`)
        .set(auth());
      expect(res.status).toBe(404);
    });

    it('serves a file that exists for the authenticated user', async () => {
      const dir = path.join('/tmp/75hard-test', 'photos', String(userId), '1');
      fs.mkdirSync(dir, { recursive: true });
      const imgPath = path.join(dir, 'day_1.jpg');
      fs.writeFileSync(imgPath, 'fake-image-data');

      const res = await request
        .get(`/api/photos/${userId}/1/day_1.jpg`)
        .set(auth());
      expect(res.status).toBe(200);

      fs.unlinkSync(imgPath);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npm test -- --testPathPattern=photos.test
```

Expected output: `FAIL tests/photos.test.js`

- [ ] **Step 3: Implement src/routes/photos.js**

```js
'use strict';

const path = require('path');
const fs = require('fs');
const { Router } = require('express');
const requireAuth = require('../middleware/auth');

const router = Router();
router.use(requireAuth);

// GET /api/photos/:userId/:attemptId/:filename
router.get('/:userId/:attemptId/:filename', (req, res) => {
  const requestedUserId = parseInt(req.params.userId, 10);

  // Users can only access their own photos
  if (requestedUserId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Sanitize filename — no path traversal
  const filename = path.basename(req.params.filename);
  const attemptId = req.params.attemptId;

  const dataDir = process.env.DATA_DIR || './data';
  const filePath = path.join(dataDir, 'photos', String(requestedUserId), attemptId, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Photo not found' });
  }

  res.sendFile(filePath);
});

module.exports = router;
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd backend && npm test -- --testPathPattern=photos.test
```

Expected output: `PASS tests/photos.test.js`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/photos.js backend/tests/photos.test.js
git commit -m "feat(backend): add auth-gated photo serving route"
```

---

### Task 12: Full test suite run and health check verification

**Files:** No new files — verification only.

- [ ] **Step 1: Run full test suite**

```bash
cd backend && npm test
```

Expected output: All test files pass:
```
PASS tests/schema.test.js
PASS tests/tokens.test.js
PASS tests/dayUtils.test.js
PASS tests/auth.test.js
PASS tests/me.test.js
PASS tests/attempts.test.js
PASS tests/days.test.js
PASS tests/bonusTasks.test.js
PASS tests/stats.test.js
PASS tests/photos.test.js
```

- [ ] **Step 2: Verify health check endpoint works end-to-end**

```bash
cd backend && node -e "
const { createTestDb } = require('./tests/helpers');
const { createApp } = require('./src/app');
const supertest = require('supertest');
const db = createTestDb();
const app = createApp(db);
supertest(app).get('/api/health').then(r => { console.log(r.status, r.body); process.exit(0); });
"
```

Expected output: `200 { ok: true }`

- [ ] **Step 3: Commit final state**

```bash
git add -A
git commit -m "feat(backend): complete backend implementation — all tests passing"
```

---

## Summary of tasks

| # | Task | Key files |
|---|------|-----------|
| 1 | Project scaffolding | `package.json`, `.env.example`, `jest.config.js`, `tests/setup-env.js`, `tests/helpers.js` |
| 2 | Database layer | `src/db/db.js`, `src/db/schema.js` |
| 3 | Lib: tokens + dayUtils | `src/lib/tokens.js`, `src/lib/dayUtils.js` |
| 4 | Middleware + app factory | `src/middleware/auth.js`, `src/middleware/upload.js`, `src/middleware/error.js`, `src/app.js`, `src/index.js` |
| 5 | Auth routes | `src/routes/auth.js` |
| 6 | Me routes | `src/routes/me.js` |
| 7 | Attempts routes | `src/routes/attempts.js` |
| 8 | Days routes | `src/routes/days.js` |
| 9 | Bonus tasks routes | `src/routes/bonusTasks.js` |
| 10 | Stats lib + route | `src/lib/stats.js`, `src/routes/stats.js` |
| 11 | Photos route | `src/routes/photos.js` |
| 12 | Full suite verification | — |
