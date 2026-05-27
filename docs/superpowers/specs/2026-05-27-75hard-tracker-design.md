# 75HARD Tracker — Design Spec
_Date: 2026-05-27_

## Overview

A multi-user web application for tracking the 75HARD challenge. Users log 6 required daily tasks, optional bonus habits, journal notes, and a progress photo each day for 75 consecutive days. Missing any required task resets the counter to Day 1.

Responsive for mobile and desktop. Data persisted in SQLite. Deployed as a single Docker container on a Kubernetes cluster, built via GitHub Actions.

---

## 1. Architecture

**Approach:** Single container — Express.js serves both the React SPA and the REST API.

```
Docker Container (:3000)
  Express.js
    /api/*   → REST API (JSON)
    /*       → React SPA static files (built into image)

PVC mount at /data
  /data/app.db          SQLite database
  /data/photos/         Uploaded progress photos
```

**Project layout:**
```
75hard/
├── backend/
│   ├── src/
│   │   ├── db/           # schema.js (DDL), db.js (better-sqlite3 singleton)
│   │   ├── routes/       # auth.js, me.js, attempts.js, days.js,
│   │   │                 # bonusTasks.js, photos.js, stats.js
│   │   ├── middleware/   # auth.js (JWT verify), upload.js (multer),
│   │   │                 # error.js (global handler)
│   │   └── index.js      # Express app entry, serves /dist
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── screens/      # TodayScreen, GridScreen, LogScreen,
│   │   │                 # PhotosScreen, StatsScreen
│   │   ├── components/   # shared atoms and blocks (see §4)
│   │   ├── api/          # thin fetch wrappers per resource
│   │   ├── hooks/        # useActiveAttempt, useDay, useStats, useAuth
│   │   ├── context/      # AuthContext, AttemptContext
│   │   └── main.jsx      # React Router v6 routes
│   └── package.json
├── k8s/
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── pvc.yaml
│   └── secret.yaml.template
├── Dockerfile            # multi-stage build
└── .github/workflows/
    └── docker.yml        # CI: build + push to ghcr.io
```

---

## 2. Design System

Pixel-perfect match to the Claude Design prototype.

| Token | Value |
|-------|-------|
| Background | `#0a0a09` |
| Text | `#f4f1ea` |
| Muted text | `#6b6b66` |
| Subtle text | `#a8a59b` |
| Border | `#1a1a18` |
| Card bg | `#0d0d0c` |
| Hover bg | `#0f0f0e` |
| Active nav bg | `#141413` |
| Miss/fail red | `#3a1410` |
| Accent (default) | `#22C55E` (user-configurable: orange `#FF4D1F`, yellow `#E8FF3A`, green `#22C55E`, blue `#3B82F6`, bone `#F4F1EA`) |
| UI font | Inter Tight (400/500/600/700/800) |
| Mono font | JetBrains Mono (400/500/600) |

Animation: `@keyframes pulse75` — today cell in the grid pulses at 1.6s ease-in-out.

---

## 3. Data Model (SQLite)

```sql
CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT UNIQUE NOT NULL,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  accent        TEXT NOT NULL DEFAULT '#22C55E',
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE attempts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date  TEXT NOT NULL,     -- ISO date YYYY-MM-DD, day 1
  ended_at    TEXT,              -- NULL = still active
  reset_day   INTEGER,           -- day number they failed on (if reset)
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE days (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id  INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  day_number  INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 75),
  date        TEXT NOT NULL,
  workout1    INTEGER NOT NULL DEFAULT 0,
  workout2    INTEGER NOT NULL DEFAULT 0,
  diet        INTEGER NOT NULL DEFAULT 0,
  water_cups  INTEGER NOT NULL DEFAULT 0 CHECK (water_cups >= 0 AND water_cups <= 32),  -- cap at 2 gal; 16 = goal, >16 allowed
  reading     INTEGER NOT NULL DEFAULT 0,
  photo_path        TEXT,              -- relative: {userId}/{attemptId}/day_{n}.jpg
  photo_uploaded_at TEXT,              -- ISO datetime; used for "earliest photo" record in Stats
  notes       TEXT NOT NULL DEFAULT '',
  pages_read  INTEGER NOT NULL DEFAULT 0,
  book        TEXT NOT NULL DEFAULT '',
  UNIQUE(attempt_id, day_number)
);
-- `completed` computed in app layer: all 6 tasks done

CREATE TABLE bonus_tasks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id  INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE bonus_completions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  day_id        INTEGER NOT NULL REFERENCES days(id) ON DELETE CASCADE,
  bonus_task_id INTEGER NOT NULL REFERENCES bonus_tasks(id) ON DELETE CASCADE,
  done          INTEGER NOT NULL DEFAULT 0,
  UNIQUE(day_id, bonus_task_id)
);

CREATE TABLE refresh_tokens (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT UNIQUE NOT NULL,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_days_attempt ON days(attempt_id);
CREATE INDEX idx_attempts_user ON attempts(user_id);
CREATE INDEX idx_bonus_tasks_attempt ON bonus_tasks(attempt_id);
```

**Key decisions:**
- `completed` is computed in the application layer (all 6 fields truthy), not stored — eliminates sync bugs.
- One active attempt per user — starting over creates a new `attempts` row; past attempts are never deleted (history preserved).
- `photo_path` is a relative filesystem path served auth-gated by Express.
- Bonus tasks are per-attempt (defined once, completed daily via join table).

---

## 4. REST API

Base path: `/api`. Auth routes public; all others require `Authorization: Bearer <accessToken>`.

### Auth
```
POST  /api/auth/register   { email, username, password }
                           → { user, accessToken, refreshToken }
POST  /api/auth/login      { email, password }
                           → { user, accessToken, refreshToken }
POST  /api/auth/refresh    { refreshToken }
                           → { accessToken, refreshToken }
POST  /api/auth/logout     { refreshToken }  → 204
```

### Me
```
GET   /api/me              → { id, email, username, accent, created_at }
PATCH /api/me              { accent? }  → updated user
```

### Attempts
```
GET   /api/attempts        → [attempt, ...]  (newest first)
POST  /api/attempts        {}  → attempt     (start new; deactivates current)
GET   /api/attempts/active → attempt | null
GET   /api/attempts/:id    → attempt
```

### Days  _(scoped to active attempt; override with ?attempt_id=)_
```
GET   /api/days                        → [day, ...]  (sparse: only persisted rows)
GET   /api/days/:dayNumber             → day | null
PUT   /api/days/:dayNumber             { workout1?, workout2?, diet?,
                                         water_cups?, reading?,
                                         notes?, pages_read?, book? }
                                       → day  (upsert)
POST  /api/days/:dayNumber/photo       multipart/form-data (field: photo)
                                       → { photo_url }
```

### Bonus Tasks
```
GET    /api/bonus-tasks           → [task, ...]
POST   /api/bonus-tasks           { label }  → task
PATCH  /api/bonus-tasks/:id       { label?, sort_order? }  → task
DELETE /api/bonus-tasks/:id       → 204
```

### Bonus Completions
```
PUT   /api/days/:dayNumber/bonus/:bonusTaskId   { done: bool }  → completion
```

### Photos
```
GET   /api/photos/:userId/:attemptId/:filename  → image file  (auth-gated)
```

### Stats  _(active attempt)_
```
GET   /api/stats   → {
  adherence_pct,       current_streak,     longest_streak,
  total_resets,        pages_read,         gallons_water,
  workout_sessions,    water_by_day[],     pages_by_day[],
  task_adherence{},    dow_pattern{},
  records: {
    most_pages, most_pages_day,
    most_water, most_water_day,
    earliest_photo, earliest_photo_day
  }
}
```

**Auth tokens:**
- Access token: JWT, 15-minute expiry, signed with `JWT_SECRET`
- Refresh token: 30-day expiry, stored as bcrypt hash in `refresh_tokens` table
- Client stores both in `localStorage`; silently refreshes on 401 responses before retrying

---

## 5. Frontend

**Routing (React Router v6):**
```
/login          LoginScreen
/register       RegisterScreen
/today          TodayScreen      ← default after login
/grid           GridScreen
/log            LogScreen
/photos         PhotosScreen
/stats          StatsScreen
```

A `<RequireAuth>` wrapper redirects unauthenticated users to `/login`.

**State management:** No Redux/Zustand — React context + `useReducer` for auth; each screen owns its own data fetched via custom hooks. Optimistic updates: UI reflects changes immediately, API call fires in background, rolls back on error.

**Key components (matching prototype atoms exactly):**
```
components/
  CheckGlyph.jsx          28×28 square checkbox with animated checkmark
  WaterDots.jsx           16-cell dot grid for cup tracking
  BinaryTask.jsx          Toggleable task row
  WaterTask.jsx           Counter task row with dot grid + +/− buttons
  PhotoTask.jsx           Photo upload task row
  DayCounter.jsx          Hero day number with progress bar
  StreakGrid.jsx          75-cell heatmap (25-col desktop, 15-col mobile)
  Stat.jsx                KPI stat card
  CovenantBanner.jsx      "Miss one task, start over" banner
  BonusBlock.jsx          Optional tasks list with inline add
  NotesBlock.jsx          Ruled-paper textarea with char count
  Sidebar.jsx             Desktop nav (220px)
  MobileTopBar.jsx        Mobile status bar + brand header
  MobileTabBar.jsx        5-tab bottom nav
  Pill.jsx                Status badge (muted / accent / danger)
  PageHeader.jsx          Eyebrow + large title + right slot
```

**Responsive breakpoint:** `< 720px` → mobile layout (bottom tab bar, stacked columns, 15-col grid). `≥ 720px` → desktop layout (sidebar, 2-col grid, 25-col streak grid).

---

## 6. Infrastructure

### Dockerfile (multi-stage)

```dockerfile
# Stage 1: build frontend
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build          # outputs to /app/frontend/dist

# Stage 2: production image
FROM node:20-alpine AS production
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/src/ ./src/
COPY --from=frontend-build /app/frontend/dist ./public

ENV NODE_ENV=production
ENV DATA_DIR=/data
ENV PORT=3000
EXPOSE 3000
CMD ["node", "src/index.js"]
```

Express serves `./public` as static files and falls back to `index.html` for SPA routing. The `/data` directory (SQLite + photos) is mounted as a PVC.

### GitHub Actions (`.github/workflows/docker.yml`)

```yaml
on:
  push:
    branches: [main]
    tags: ["v*"]

jobs:
  build-push:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v5
        with:
          push: true
          tags: |
            ghcr.io/${{ github.repository }}:latest
            ghcr.io/${{ github.repository }}:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

### Kubernetes manifests (`k8s/`)

**pvc.yaml** — 5Gi ReadWriteOnce volume for `/data`

**deployment.yaml** — single replica, image from GHCR, mounts PVC at `/data`, reads `JWT_SECRET` from Secret

**service.yaml** — ClusterIP on port 3000

**ingress.yaml** — host-based routing + TLS via cert-manager annotation

**secret.yaml.template** — `JWT_SECRET` (not committed; injected in cluster or via CI secret)

---

## 7. Error Handling & Edge Cases

- **Day not yet started:** `GET /api/days/:n` returns `null`; frontend renders unchecked state with `day_number` computed from `attempt.start_date + (n-1) days`
- **Reset:** `POST /api/attempts` closes current attempt (`is_active=0`, `ended_at=now`), creates new one. Frontend shows attempt history in Stats.
- **Photo upload:** Multer limits file size to 10MB, accepts `image/*` only. Stored as `{userId}/{attemptId}/day_{n}.<ext>` — overwriting if re-uploaded same day.
- **Auth expiry:** Frontend intercepts 401, calls `/api/auth/refresh`, retries original request once. If refresh also fails, redirects to `/login`.
- **Concurrent writes:** SQLite WAL mode enabled; single-writer assumption holds for personal/small-team use.

---

## 8. Out of Scope (this iteration)

- Push notifications / reminders
- Social/sharing features
- Export (CSV/PDF)
- Dark/light theme toggle (always dark)
- Admin panel
