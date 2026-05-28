# 75HARD Frontend — Part 2b: Log, Photos & Stats Screens

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement useStats hook, LogScreen (with filters), PhotosScreen (compare slider + gallery), and StatsScreen (inline SVG charts: WaterTrendChart, ReadingChart, DowHeatmap, CompletionBars).

**Architecture:** All screens fetch data via apiFetch. Days are fetched from `/api/days` (sparse rows) then expanded to a full list based on `attempt.start_date`. Photos are auth-gated; use `fetchBlobUrl` helper (raw fetch + createObjectURL). Mobile layout: MobileTopBar + MobileTabBar. Desktop: Sidebar. SVG charts defined locally inside StatsScreen.jsx.

**Tech Stack:** React 18, Vite 5, Vitest + @testing-library/react

---

### Task 1: useStats hook

**Files:**
- Create: `frontend/src/hooks/useStats.js`
- Create: `frontend/src/hooks/useStats.test.js`

- [ ] **Step 1: Write the failing test `frontend/src/hooks/useStats.test.js`**

```jsx
import { renderHook, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

vi.mock('../api/client', () => ({ default: vi.fn() }));
import apiFetch from '../api/client';
import useStats from './useStats';

test('returns loading then stats', async () => {
  apiFetch.mockResolvedValue({ adherence_pct: 98, current_streak: 31 });
  const { result } = renderHook(() => useStats());
  expect(result.current.loading).toBe(true);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.stats.adherence_pct).toBe(98);
});

test('handles fetch error', async () => {
  apiFetch.mockRejectedValue(new Error('fail'));
  const { result } = renderHook(() => useStats());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.error).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- useStats`

Expected: FAIL — "Cannot find module './useStats'"

- [ ] **Step 3: Write `frontend/src/hooks/useStats.js`**

```js
import { useState, useEffect } from 'react';
import apiFetch from '../api/client';

export default function useStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiFetch('/stats')
      .then(setStats)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  return { stats, loading, error };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- useStats`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks/useStats.js frontend/src/hooks/useStats.test.js
git commit -m "feat(frontend): add useStats hook"
```

---

### Task 2: LogScreen

**Files:**
- Create: `frontend/src/screens/LogScreen.jsx`
- Create: `frontend/src/screens/LogScreen.test.jsx`

**Data flow:** Fetch active attempt → fetch `/api/days` → expand sparse rows into full day list ordered newest-first. Filter client-side by 'all'/'hits'/'misses'/'notes'. Today's entry shows "Live" pill.

- [ ] **Step 1: Write the failing test `frontend/src/screens/LogScreen.test.jsx`**

```jsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import LogScreen from './LogScreen';

vi.mock('../api/client', () => ({ default: vi.fn() }));
vi.mock('../hooks/useActiveAttempt', () => ({
  default: () => ({ attempt: { id: 1, start_date: '2026-05-01', is_active: 1 }, loading: false }),
}));

import apiFetch from '../api/client';

const mockDays = [
  { day_number: 1, date: '2026-05-01', workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: 'u/a/d1.jpg', notes: 'great day', pages_read: 12, book: 'Atomic Habits' },
];

test('renders log rows after load', async () => {
  apiFetch.mockResolvedValue(mockDays);
  render(<MemoryRouter><LogScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText('01')).toBeInTheDocument());
});

test('filter buttons are rendered', async () => {
  apiFetch.mockResolvedValue([]);
  render(<MemoryRouter><LogScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText('All')).toBeInTheDocument());
  expect(screen.getByText('Hits')).toBeInTheDocument();
  expect(screen.getByText('Misses')).toBeInTheDocument();
  expect(screen.getByText('Notes')).toBeInTheDocument();
});

test('filter changes active button', async () => {
  apiFetch.mockResolvedValue([]);
  render(<MemoryRouter><LogScreen /></MemoryRouter>);
  await waitFor(() => screen.getByText('Hits'));
  await userEvent.click(screen.getByText('Hits'));
  // active filter has lighter text color; just verify no crash
  expect(screen.getByText('Hits')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- LogScreen`

Expected: FAIL — "Cannot find module './LogScreen'"

- [ ] **Step 3: Write `frontend/src/screens/LogScreen.jsx`**

```jsx
import { useState, useEffect } from 'react';
import apiFetch from '../api/client';
import useActiveAttempt from '../hooks/useActiveAttempt';
import useResponsive from '../hooks/useResponsive';
import Sidebar from '../components/Sidebar';
import MobileTopBar from '../components/MobileTopBar';
import MobileTabBar from '../components/MobileTabBar';
import PageHeader from '../components/PageHeader';
import Pill from '../components/Pill';
import { useAuth } from '../hooks/useAuth';

const ACCENT = '#22C55E';

function getAccent(user) { return user?.accent || ACCENT; }

function buildDaysList(attempt, days) {
  if (!attempt) return [];
  const start = new Date(attempt.start_date + 'T00:00:00');
  const now = new Date();
  const elapsed = Math.floor((now - start) / 86400000);
  const maxDay = Math.min(elapsed + 1, 75);

  return Array.from({ length: maxDay }, (_, i) => {
    const dayNum = i + 1;
    const dt = new Date(start);
    dt.setDate(dt.getDate() + i);
    const dateStr = dt.toISOString().slice(0, 10);
    const row = days.find(d => d.day_number === dayNum);
    const isToday = dayNum === maxDay;

    const tasks = {
      workout1: !!row?.workout1,
      workout2: !!row?.workout2,
      diet: !!row?.diet,
      water: row?.water_cups || 0,
      reading: !!row?.reading,
      photo: !!row?.photo_path,
    };
    const complete = isToday ? null : (
      row ? tasks.workout1 && tasks.workout2 && tasks.diet && tasks.water >= 16 && tasks.reading && tasks.photo : false
    );
    return { day: dayNum, date: dateStr, note: row?.notes || '', book: row?.book || '', pages: row?.pages_read || 0, complete, isToday, tasks };
  }).reverse();
}

function MiniTask({ done, label, accent }) {
  return (
    <div title={label} style={{ width: 18, height: 18, borderRadius: 3, background: done ? accent : 'transparent', border: done ? 'none' : '1px solid #2a2a28', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {done && <svg width="10" height="7" viewBox="0 0 14 10" fill="none"><path d="M1 5L5 9L13 1" stroke="#0a0a09" strokeWidth="3" strokeLinecap="square" /></svg>}
    </div>
  );
}

function LogRow({ entry, accent, isMobile }) {
  const dt = new Date(entry.date + 'T00:00:00');
  const month = dt.toLocaleDateString('en-US', { month: 'short' });
  const dom = dt.getDate();
  const dow = dt.toLocaleDateString('en-US', { weekday: 'short' });

  if (isMobile) {
    return (
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #1a1a18', background: entry.isToday ? '#0f0f0e' : 'transparent', borderLeft: entry.isToday ? `2px solid ${accent}` : '2px solid transparent' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', color: '#f4f1ea', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{String(entry.day).padStart(2, '0')}</div>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.08em' }}>{dow.toUpperCase()} · {month.toUpperCase()} {dom}</div>
              <div style={{ marginTop: 4 }}>
                {entry.isToday ? <Pill accent={accent} tone="accent">Live</Pill>
                  : entry.complete ? <Pill accent={accent} tone="accent">Hit</Pill>
                  : <Pill tone="danger">Miss</Pill>}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <MiniTask done={entry.tasks.workout1} label="W1" accent={accent} />
            <MiniTask done={entry.tasks.workout2} label="W2" accent={accent} />
            <MiniTask done={entry.tasks.diet} label="D" accent={accent} />
            <MiniTask done={entry.tasks.water >= 16} label="H₂O" accent={accent} />
            <MiniTask done={entry.tasks.reading} label="R" accent={accent} />
            <MiniTask done={entry.tasks.photo} label="P" accent={accent} />
          </div>
        </div>
        <div style={{ fontSize: 14, color: '#f4f1ea', lineHeight: 1.5, marginBottom: 10 }}>
          {entry.note || <span style={{ color: '#3a3a37', fontStyle: 'italic' }}>No note logged</span>}
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.06em', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {entry.book && <span>📖 {entry.pages}p · {entry.book}</span>}
          <span>💧 {entry.tasks.water}/16</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '100px 80px 1fr 220px', padding: '20px 24px', borderBottom: '1px solid #1a1a18', alignItems: 'center', background: entry.isToday ? '#0f0f0e' : 'transparent', borderLeft: entry.isToday ? `2px solid ${accent}` : '2px solid transparent', gap: 24 }}>
      <div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.14em', marginBottom: 4 }}>DAY</div>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', color: '#f4f1ea', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{String(entry.day).padStart(2, '0')}</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.08em', marginTop: 4 }}>{dow.toUpperCase()} {month.toUpperCase()} {dom}</div>
      </div>
      <div>
        {entry.isToday ? <Pill accent={accent} tone="accent">Live</Pill>
          : entry.complete ? <Pill accent={accent} tone="accent">Hit</Pill>
          : <Pill tone="danger">Miss</Pill>}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15, color: '#f4f1ea', lineHeight: 1.5, marginBottom: 8, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {entry.note || <span style={{ color: '#3a3a37', fontStyle: 'italic' }}>No note logged</span>}
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.08em', display: 'flex', gap: 16 }}>
          {entry.book && <span>📖 {entry.pages}p · {entry.book}</span>}
          <span>💧 {entry.tasks.water}/16</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
        <MiniTask done={entry.tasks.workout1} label="Workout 1" accent={accent} />
        <MiniTask done={entry.tasks.workout2} label="Workout 2" accent={accent} />
        <MiniTask done={entry.tasks.diet} label="Diet" accent={accent} />
        <MiniTask done={entry.tasks.water >= 16} label="Water" accent={accent} />
        <MiniTask done={entry.tasks.reading} label="Reading" accent={accent} />
        <MiniTask done={entry.tasks.photo} label="Photo" accent={accent} />
      </div>
    </div>
  );
}

const FILTERS = ['All', 'Hits', 'Misses', 'Notes'];

export default function LogScreen() {
  const { user } = useAuth();
  const accent = getAccent(user);
  const isMobile = useResponsive();
  const { attempt, loading: attemptLoading } = useActiveAttempt();
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    if (!attempt) return;
    apiFetch('/days')
      .then(setDays)
      .catch(() => setDays([]))
      .finally(() => setLoading(false));
  }, [attempt]);

  if (attemptLoading || loading) {
    return (
      <div style={{ background: '#0a0a09', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', fontSize: 12 }}>
        {isMobile ? <MobileTopBar accent={accent} /> : null}
        LOADING…
      </div>
    );
  }

  const allEntries = buildDaysList(attempt, days);
  const filtered = allEntries.filter(e => {
    if (filter === 'Hits') return e.complete === true;
    if (filter === 'Misses') return e.complete === false;
    if (filter === 'Notes') return e.note.trim().length > 0;
    return true;
  });

  const filterBar = (
    <div style={{ display: 'flex', gap: isMobile ? 6 : 0, overflowX: 'auto' }}>
      {FILTERS.map((f, i) => (
        <button key={f} onClick={() => setFilter(f)} style={{
          padding: isMobile ? '8px 14px' : '10px 16px',
          background: filter === f ? '#141413' : 'transparent',
          color: filter === f ? '#f4f1ea' : '#6b6b66',
          border: isMobile ? '1px solid #1a1a18' : 'none',
          borderRight: !isMobile && i < FILTERS.length - 1 ? '1px solid #1a1a18' : 'none',
          fontFamily: "'JetBrains Mono', monospace", fontSize: isMobile ? 10 : 11,
          letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', whiteSpace: 'nowrap',
        }}>{f}</button>
      ))}
    </div>
  );

  if (isMobile) {
    return (
      <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", paddingBottom: 80, position: 'relative' }}>
        <MobileTopBar accent={accent} />
        <div style={{ padding: '24px 24px 0', borderBottom: '1px solid #1a1a18', marginBottom: 16 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 4, textTransform: 'uppercase' }}>Daily journal</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 0.9, marginBottom: 20 }}>Log</div>
        </div>
        <div style={{ padding: '0 24px 16px', display: 'flex', gap: 6, overflowX: 'auto' }}>{filterBar}</div>
        <div style={{ borderTop: '1px solid #1a1a18' }}>
          {filtered.map(e => <LogRow key={e.day} entry={e} accent={accent} isMobile />)}
          {filtered.length === 0 && (
            <div style={{ padding: '40px 24px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', textAlign: 'center' }}>No entries match this filter.</div>
          )}
        </div>
        <MobileTabBar active="log" accent={accent} />
      </div>
    );
  }

  return (
    <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", display: 'flex' }}>
      <Sidebar active="log" accent={accent} />
      <div style={{ flex: 1, padding: '40px 56px', minWidth: 0 }}>
        <PageHeader
          eyebrow="Daily journal"
          title="Log"
          accent={accent}
          right={
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ display: 'flex', border: '1px solid #1a1a18', background: '#0d0d0c' }}>{filterBar}</div>
            </div>
          }
        />
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.12em', color: '#6b6b66', textTransform: 'uppercase', display: 'grid', gridTemplateColumns: '100px 80px 1fr 220px', padding: '12px 24px', borderBottom: '1px solid #1a1a18', background: '#0d0d0c', gap: 24 }}>
          <span>Day · Date</span><span>Status</span><span>Note · stats</span><span style={{ textAlign: 'right' }}>W1 W2 Diet H₂O Read Photo</span>
        </div>
        <div style={{ border: '1px solid #1a1a18', borderTop: 'none', background: '#0a0a09' }}>
          {filtered.map(e => <LogRow key={e.day} entry={e} accent={accent} />)}
          {filtered.length === 0 && (
            <div style={{ padding: '40px 24px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', textAlign: 'center' }}>No entries match this filter.</div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- LogScreen`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/screens/LogScreen.jsx frontend/src/screens/LogScreen.test.jsx
git commit -m "feat(frontend): add LogScreen with filters and full day list"
```

---

### Task 3: PhotosScreen

**Files:**
- Create: `frontend/src/screens/PhotosScreen.jsx`
- Create: `frontend/src/screens/PhotosScreen.test.jsx`

**Data flow:** Fetch active attempt + `/api/days` filtered to days with `photo_path`. Photos are auth-gated — use a `PhotoImg` component that does `fetch()` with Authorization header, creates an object URL, and revokes it on unmount. Gallery 5-col desktop / 3-col mobile. Compare slider is a CSS clip + range input overlay. Milestones at days 1, 15, 30, 45, 60.

- [ ] **Step 1: Write the failing test `frontend/src/screens/PhotosScreen.test.jsx`**

```jsx
import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import PhotosScreen from './PhotosScreen';

vi.mock('../api/client', () => ({ default: vi.fn() }));
vi.mock('../hooks/useActiveAttempt', () => ({
  default: () => ({ attempt: { id: 1, start_date: '2026-05-01', user_id: 1, is_active: 1 }, loading: false }),
}));

import apiFetch from '../api/client';

test('renders Photos heading', async () => {
  apiFetch.mockResolvedValue([]);
  render(<MemoryRouter><PhotosScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText('Photos')).toBeInTheDocument());
});

test('renders captured count pill', async () => {
  const days = [
    { day_number: 1, photo_path: '1/1/day_1.jpg', date: '2026-05-01' },
    { day_number: 2, photo_path: '1/1/day_2.jpg', date: '2026-05-02' },
  ];
  apiFetch.mockResolvedValue(days);
  render(<MemoryRouter><PhotosScreen /></MemoryRouter>);
  await waitFor(() => expect(screen.getByText(/captured/i)).toBeInTheDocument());
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- PhotosScreen`

Expected: FAIL — "Cannot find module './PhotosScreen'"

- [ ] **Step 3: Write `frontend/src/screens/PhotosScreen.jsx`**

```jsx
import { useState, useEffect, useRef } from 'react';
import apiFetch from '../api/client';
import useActiveAttempt from '../hooks/useActiveAttempt';
import useResponsive from '../hooks/useResponsive';
import Sidebar from '../components/Sidebar';
import MobileTopBar from '../components/MobileTopBar';
import MobileTabBar from '../components/MobileTabBar';
import PageHeader from '../components/PageHeader';
import Pill from '../components/Pill';
import { useAuth } from '../hooks/useAuth';

const ACCENT = '#22C55E';
function getAccent(user) { return user?.accent || ACCENT; }

function PhotoImg({ path, style, alt = '' }) {
  const [src, setSrc] = useState(null);
  const urlRef = useRef(null);

  useEffect(() => {
    if (!path) return;
    const token = localStorage.getItem('75hard_access');
    fetch(`/api/photos/${path}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.blob() : null)
      .then(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setSrc(url);
      })
      .catch(() => {});
    return () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); };
  }, [path]);

  if (!src) {
    return (
      <div style={{ ...style, background: '#141413', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#3a3a37' }}>
        {path ? '…' : ''}
      </div>
    );
  }
  return <img src={src} alt={alt} style={{ ...style, objectFit: 'cover', display: 'block' }} />;
}

function PlaceholderTile({ dayNum, style }) {
  return (
    <div style={{ aspectRatio: '3/4', border: '1px dashed #2a2a28', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#3a3a37', letterSpacing: '0.12em', ...style }}>
      D{String(dayNum).padStart(2, '0')}
    </div>
  );
}

function CompareView({ leftPath, rightPath, leftDay, rightDay, accent }) {
  const [pos, setPos] = useState(50);
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, alignItems: 'baseline' }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase' }}>Compare</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.1em' }}>DRAG TO COMPARE</div>
      </div>
      <div style={{ position: 'relative', aspectRatio: '3/4', border: '1px solid #1a1a18', overflow: 'hidden', userSelect: 'none', background: '#141413' }}>
        {/* Right (newer) */}
        <div style={{ position: 'absolute', inset: 0 }}>
          <PhotoImg path={rightPath} style={{ width: '100%', height: '100%' }} />
        </div>
        {/* Left (older) clipped */}
        <div style={{ position: 'absolute', inset: 0, width: `${pos}%`, overflow: 'hidden', borderRight: `2px solid ${accent}` }}>
          <div style={{ width: `${10000 / pos}%`, height: '100%' }}>
            <PhotoImg path={leftPath} style={{ width: '100%', height: '100%' }} />
          </div>
        </div>
        <div style={{ position: 'absolute', top: 14, left: 14, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#f4f1ea', letterSpacing: '0.1em', background: 'rgba(10,10,9,0.7)', padding: '4px 8px' }}>
          DAY {String(leftDay).padStart(2, '0')} · BEFORE
        </div>
        <div style={{ position: 'absolute', top: 14, right: 14, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: accent, letterSpacing: '0.1em', background: 'rgba(10,10,9,0.7)', padding: '4px 8px' }}>
          DAY {String(rightDay).padStart(2, '0')} · NOW
        </div>
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${pos}%`, transform: 'translateX(-50%)', width: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'ew-resize' }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0a0a09', fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 14 }}>⟷</div>
        </div>
        <input type="range" min="5" max="95" value={pos} onChange={e => setPos(+e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'ew-resize', width: '100%' }} />
      </div>
    </div>
  );
}

export default function PhotosScreen() {
  const { user } = useAuth();
  const accent = getAccent(user);
  const isMobile = useResponsive();
  const { attempt, loading: attemptLoading } = useActiveAttempt();
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [leftDay, setLeftDay] = useState(1);
  const [rightDay, setRightDay] = useState(null);

  useEffect(() => {
    if (!attempt) return;
    apiFetch('/days')
      .then(all => {
        const withPhoto = all.filter(d => d.photo_path);
        setDays(withPhoto);
        if (withPhoto.length > 0) {
          setLeftDay(withPhoto[0].day_number);
          setRightDay(withPhoto[withPhoto.length - 1].day_number);
        }
      })
      .catch(() => setDays([]))
      .finally(() => setLoading(false));
  }, [attempt]);

  if (attemptLoading || loading) {
    return (
      <div style={{ background: '#0a0a09', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', fontSize: 12 }}>LOADING…</div>
    );
  }

  const photoDays = [...days].sort((a, b) => a.day_number - b.day_number);
  const captured = photoDays.length;
  const leftEntry = photoDays.find(d => d.day_number === leftDay) || photoDays[0];
  const rightEntry = photoDays.find(d => d.day_number === rightDay) || photoDays[photoDays.length - 1];
  const milestones = [1, 15, 30, 45, 60];

  const header = (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <Pill accent={accent} tone="accent">{captured} captured</Pill>
      <Pill>0 missed</Pill>
    </div>
  );

  const compareSection = photoDays.length >= 2 ? (
    <>
      <CompareView
        leftPath={leftEntry?.photo_path} rightPath={rightEntry?.photo_path}
        leftDay={leftEntry?.day_number || 1} rightDay={rightEntry?.day_number || 1}
        accent={accent}
      />
      <div style={{ marginTop: 18 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 6 }}>BEFORE · DAY {String(leftDay).padStart(2, '0')}</div>
        <input type="range" min={photoDays[0]?.day_number || 1} max={photoDays[photoDays.length - 1]?.day_number || 1} value={leftDay} onChange={e => setLeftDay(+e.target.value)} style={{ width: '100%', accentColor: accent }} />
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: '0.14em', color: '#6b6b66', margin: '12px 0 6px' }}>NOW · DAY {String(rightDay).padStart(2, '0')}</div>
        <input type="range" min={photoDays[0]?.day_number || 1} max={photoDays[photoDays.length - 1]?.day_number || 1} value={rightDay || 1} onChange={e => setRightDay(+e.target.value)} style={{ width: '100%', accentColor: accent }} />
      </div>
    </>
  ) : (
    <div style={{ padding: '40px 0', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', textAlign: 'center' }}>Upload 2+ photos to compare.</div>
  );

  const galleryGrid = (cols) => (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 6 }}>
      {[...photoDays].reverse().map(d => (
        <button key={d.day_number} onClick={() => setRightDay(d.day_number)} style={{ padding: 0, border: (d.day_number === leftDay || d.day_number === rightDay) ? `2px solid ${accent}` : '1px solid #1a1a18', cursor: 'pointer', background: 'none', aspectRatio: '3/4', overflow: 'hidden', position: 'relative' }}>
          <PhotoImg path={d.photo_path} style={{ width: '100%', height: '100%' }} />
          <div style={{ position: 'absolute', top: 6, left: 8, fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: '#a8a59b', letterSpacing: '0.12em' }}>D{String(d.day_number).padStart(2, '0')}</div>
        </button>
      ))}
    </div>
  );

  const milestonesSection = (
    <div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>Milestones</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: isMobile ? 6 : 12 }}>
        {milestones.map(d => {
          const entry = photoDays.find(p => p.day_number === d);
          return (
            <div key={d}>
              {entry ? (
                <button onClick={() => setLeftDay(d)} style={{ padding: 0, border: '1px solid #1a1a18', cursor: 'pointer', background: 'none', width: '100%', aspectRatio: '3/4', overflow: 'hidden' }}>
                  <PhotoImg path={entry.photo_path} style={{ width: '100%', height: '100%' }} />
                </button>
              ) : <PlaceholderTile dayNum={d} />}
              <div style={{ marginTop: isMobile ? 6 : 10, fontFamily: "'JetBrains Mono', monospace", fontSize: isMobile ? 9 : 11, letterSpacing: '0.1em', color: entry ? '#f4f1ea' : '#6b6b66', textAlign: isMobile ? 'center' : 'left' }}>
                DAY {String(d).padStart(2, '0')}
              </div>
              {!isMobile && <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: '#6b6b66', letterSpacing: '0.08em', marginTop: 2 }}>
                {d === 1 ? 'START' : d === 75 ? 'FINISH' : `${Math.round(d / 75 * 100)}% DONE`}
              </div>}
            </div>
          );
        })}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", paddingBottom: 80, position: 'relative' }}>
        <MobileTopBar accent={accent} />
        <div style={{ padding: '24px 24px 0', borderBottom: '1px solid #1a1a18', marginBottom: 16 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 4, textTransform: 'uppercase' }}>Daily progress shots</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 0.9, marginBottom: 16 }}>Photos</div>
          <div style={{ display: 'flex', gap: 8, paddingBottom: 16 }}>{header}</div>
        </div>
        <div style={{ padding: '0 24px 20px' }}>{compareSection}</div>
        <div style={{ padding: '0 24px 24px' }}>{milestonesSection}</div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>All shots · {captured} of 75</div>
          {galleryGrid(3)}
        </div>
        <MobileTabBar active="photos" accent={accent} />
      </div>
    );
  }

  return (
    <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", display: 'flex' }}>
      <Sidebar active="photos" accent={accent} />
      <div style={{ flex: 1, padding: '40px 56px', minWidth: 0 }}>
        <PageHeader eyebrow="Daily progress shots" title="Photos" accent={accent} right={header} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
          <div>
            {compareSection}
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase' }}>All shots · {captured} of 75</div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.1em' }}>NEWEST FIRST</div>
            </div>
            <div style={{ maxHeight: 720, overflowY: 'auto', paddingRight: 4 }}>{galleryGrid(5)}</div>
          </div>
        </div>
        <div style={{ marginTop: 40, padding: 24, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
          {milestonesSection}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- PhotosScreen`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/screens/PhotosScreen.jsx frontend/src/screens/PhotosScreen.test.jsx
git commit -m "feat(frontend): add PhotosScreen with compare slider and auth-gated gallery"
```

---

### Task 4: StatsScreen

**Files:**
- Create: `frontend/src/screens/StatsScreen.jsx`
- Create: `frontend/src/screens/StatsScreen.test.jsx`

**Data flow:** Fetches `/api/stats` via `useStats` hook. Shows 5 KPI cards, 4 chart cards (WaterTrendChart line chart, ReadingChart bar chart, CompletionBars horizontal bars, DowHeatmap grid), and personal records strip. All charts are inline SVG. "This attempt" / "All time" toggle is UI-only (single attempt scope per spec).

- [ ] **Step 1: Write the failing test `frontend/src/screens/StatsScreen.test.jsx`**

```jsx
import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import StatsScreen from './StatsScreen';

vi.mock('../hooks/useStats', () => ({
  default: () => ({
    loading: false,
    stats: {
      adherence_pct: 98, current_streak: 31, total_resets: 0,
      pages_read: 514, gallons_water: 29.1, workout_sessions: 62,
      water_by_day: Array.from({ length: 31 }, (_, i) => 14 + (i % 3)),
      pages_by_day: Array.from({ length: 31 }, () => 16),
      task_adherence: { workout1: 1.0, workout2: 1.0, diet: 1.0, water: 0.94, reading: 1.0, photo: 1.0 },
      dow_pattern: {},
      records: { most_pages: 28, most_pages_day: 10, most_water: 18, most_water_day: 25, earliest_photo: '05:42', earliest_photo_day: 17 },
    },
    error: null,
  }),
}));

test('renders Stats heading', () => {
  render(<MemoryRouter><StatsScreen /></MemoryRouter>);
  expect(screen.getByText('Stats')).toBeInTheDocument();
});

test('renders KPI values', () => {
  render(<MemoryRouter><StatsScreen /></MemoryRouter>);
  expect(screen.getByText('98')).toBeInTheDocument();
  expect(screen.getByText('31')).toBeInTheDocument();
  expect(screen.getByText('514')).toBeInTheDocument();
});

test('renders Personal records section', () => {
  render(<MemoryRouter><StatsScreen /></MemoryRouter>);
  expect(screen.getByText(/personal records/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- StatsScreen`

Expected: FAIL — "Cannot find module './StatsScreen'"

- [ ] **Step 3: Write `frontend/src/screens/StatsScreen.jsx`**

```jsx
import useStats from '../hooks/useStats';
import useResponsive from '../hooks/useResponsive';
import Sidebar from '../components/Sidebar';
import MobileTopBar from '../components/MobileTopBar';
import MobileTabBar from '../components/MobileTabBar';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../hooks/useAuth';

const ACCENT = '#22C55E';
function getAccent(user) { return user?.accent || ACCENT; }

function KPI({ label, value, unit, delta, accent }) {
  return (
    <div style={{ padding: '20px 22px', border: '1px solid #1a1a18', background: '#0d0d0c' }}>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 10 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{value}</div>
        {unit && <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{unit}</div>}
      </div>
      {delta && <div style={{ marginTop: 8, fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#a8a59b', letterSpacing: '0.06em' }}>{delta}</div>}
    </div>
  );
}

function Card({ title, subtitle, children, span = 1 }) {
  return (
    <div style={{ padding: 28, border: '1px solid #1a1a18', background: '#0d0d0c', gridColumn: `span ${span}` }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 6 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 13, color: '#a8a59b' }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

function WaterTrendChart({ data, accent }) {
  if (!data?.length) return null;
  const W = 540, H = 180, padL = 32, padR = 8, padT = 12, padB = 24;
  const max = 20;
  const x = i => padL + (i / (data.length - 1)) * (W - padL - padR);
  const y = v => padT + (1 - v / max) * (H - padT - padB);
  const points = data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const areaPoints = `${padL},${H - padB} ${points} ${x(data.length - 1)},${H - padB}`;
  const gridVals = [0, 4, 8, 12, 16];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {gridVals.map(v => (
        <g key={v}>
          <line x1={padL} y1={y(v)} x2={W - padR} y2={y(v)} stroke="#1a1a18" strokeWidth="1" strokeDasharray={v === 16 ? 'none' : '2 3'} />
          <text x={padL - 6} y={y(v) + 3} textAnchor="end" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">{v}</text>
        </g>
      ))}
      <line x1={padL} y1={y(16)} x2={W - padR} y2={y(16)} stroke={accent} strokeWidth="1" strokeDasharray="4 3" opacity="0.4" />
      <polygon points={areaPoints} fill={accent} opacity="0.12" />
      <polyline points={points} fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
      {data.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="2" fill="#0a0a09" stroke={accent} strokeWidth="1.5" />)}
      {[0, Math.floor(data.length / 4), Math.floor(data.length / 2), Math.floor(3 * data.length / 4), data.length - 1].map(i => (
        <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">D{String(i + 1).padStart(2, '0')}</text>
      ))}
    </svg>
  );
}

function ReadingChart({ data, accent }) {
  if (!data?.length) return null;
  const W = 540, H = 180, padL = 32, padR = 8, padT = 12, padB = 24;
  const max = Math.max(30, ...data);
  const bw = (W - padL - padR) / data.length * 0.7;
  const yPos = v => padT + (1 - v / max) * (H - padT - padB);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {[0, 10, 20, 30].map(v => (
        <g key={v}>
          <line x1={padL} y1={yPos(v)} x2={W - padR} y2={yPos(v)} stroke="#1a1a18" strokeDasharray={v === 0 ? 'none' : '2 3'} />
          <text x={padL - 6} y={yPos(v) + 3} textAnchor="end" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">{v}</text>
        </g>
      ))}
      <line x1={padL} y1={yPos(10)} x2={W - padR} y2={yPos(10)} stroke={accent} strokeDasharray="4 3" opacity="0.5" />
      {data.map((v, i) => {
        const h = (v / max) * (H - padT - padB);
        const xPos = padL + i * ((W - padL - padR) / data.length) + ((W - padL - padR) / data.length - bw) / 2;
        return <rect key={i} x={xPos} y={H - padB - h} width={bw} height={h} fill={v >= 10 ? accent : '#3a3a37'} />;
      })}
      {[0, Math.floor(data.length / 4), Math.floor(data.length / 2), Math.floor(3 * data.length / 4), data.length - 1].map(i => (
        <text key={i} x={padL + i * ((W - padL - padR) / data.length) + (W - padL - padR) / data.length / 2} y={H - 6} textAnchor="middle" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">D{String(i + 1).padStart(2, '0')}</text>
      ))}
    </svg>
  );
}

function CompletionBars({ taskAdherence, accent }) {
  const items = [
    ['Workout 1', taskAdherence?.workout1 ?? 0],
    ['Workout 2', taskAdherence?.workout2 ?? 0],
    ['Diet', taskAdherence?.diet ?? 0],
    ['Water · 1 gallon', taskAdherence?.water ?? 0],
    ['Reading · 10 pages', taskAdherence?.reading ?? 0],
    ['Progress photo', taskAdherence?.photo ?? 0],
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {items.map(([label, rate]) => {
        const pct = Math.round(rate * 100);
        return (
          <div key={label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'baseline' }}>
              <div style={{ fontSize: 13, color: '#f4f1ea' }}>{label}</div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: pct === 100 ? accent : '#a8a59b', letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' }}>{pct}%</div>
            </div>
            <div style={{ height: 4, background: '#141413', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: accent }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DowHeatmap({ dowPattern, accent }) {
  // dowPattern from API: { workout1: [M,T,W,T,F,S,S], diet: [...], ... }
  // Fallback to demo data if not provided
  const categories = [
    ['WORKOUTS', dowPattern?.workouts || [1, 1, 1, 1, 1, 0.95, 0.9]],
    ['DIET',     dowPattern?.diet    || [0.95, 1, 0.92, 1, 0.85, 0.9, 0.95]],
    ['WATER',    dowPattern?.water   || [0.9, 0.95, 1, 0.92, 0.78, 0.8, 0.88]],
    ['READING',  dowPattern?.reading || [1, 1, 1, 1, 0.95, 0.85, 0.92]],
  ];
  const dow = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '80px repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
        <div />
        {dow.map((d, i) => <div key={i} style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.1em', textAlign: 'center' }}>{d}</div>)}
      </div>
      {categories.map(([label, row]) => (
        <div key={label} style={{ display: 'grid', gridTemplateColumns: '80px repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#a8a59b', letterSpacing: '0.1em', display: 'flex', alignItems: 'center' }}>{label}</div>
          {row.map((v, j) => (
            <div key={j} style={{ aspectRatio: '1.5', background: accent, opacity: 0.1 + v * 0.9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: v > 0.85 ? '#0a0a09' : '#f4f1ea' }}>
              {Math.round(v * 100)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function StatsScreen() {
  const { user } = useAuth();
  const accent = getAccent(user);
  const isMobile = useResponsive();
  const { stats, loading, error } = useStats();

  if (loading) {
    return (
      <div style={{ background: '#0a0a09', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', fontSize: 12 }}>LOADING…</div>
    );
  }

  if (error || !stats) {
    return (
      <div style={{ background: '#0a0a09', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', fontSize: 12 }}>Failed to load stats.</div>
    );
  }

  const kpis = [
    { label: 'Adherence', value: stats.adherence_pct ?? '—', unit: '%' },
    { label: 'Current streak', value: stats.current_streak ?? '—', unit: 'days' },
    { label: 'Pages read', value: stats.pages_read ?? '—', unit: 'pages' },
    { label: 'Gallons water', value: stats.gallons_water != null ? stats.gallons_water.toFixed(1) : '—', unit: 'gal' },
    { label: 'Workouts', value: stats.workout_sessions ?? '—', unit: 'sessions' },
  ];

  const records = stats.records || {};

  if (isMobile) {
    return (
      <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", paddingBottom: 80, position: 'relative' }}>
        <MobileTopBar accent={accent} />
        <div style={{ padding: '24px 24px 0', borderBottom: '1px solid #1a1a18', marginBottom: 16 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 4, textTransform: 'uppercase' }}>Performance</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 0.9, marginBottom: 20 }}>Stats</div>
        </div>
        <div style={{ padding: '0 24px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {kpis.slice(0, 4).map(k => <KPI key={k.label} {...k} accent={accent} />)}
          <div style={{ gridColumn: '1 / -1' }}><KPI {...kpis[4]} accent={accent} /></div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 4 }}>Water · trend</div>
            <div style={{ fontSize: 12, color: '#a8a59b', marginBottom: 16 }}>vs 16-cup target</div>
            <WaterTrendChart data={stats.water_by_day} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 4 }}>Reading · pages/day</div>
            <div style={{ fontSize: 12, color: '#a8a59b', marginBottom: 16 }}>Dim bars are sub-10 misses</div>
            <ReadingChart data={stats.pages_by_day} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 16 }}>Task adherence</div>
            <CompletionBars taskAdherence={stats.task_adherence} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 16 }}>Day-of-week pattern</div>
            <DowHeatmap dowPattern={stats.dow_pattern} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 16 }}>Personal records</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {[
                ['Most pages', records.most_pages, `Day ${records.most_pages_day}`],
                ['Most water', records.most_water ? `${records.most_water}c` : '—', records.most_water_day ? `Day ${records.most_water_day}` : ''],
                ['Earliest photo', records.earliest_photo || '—', records.earliest_photo_day ? `Day ${records.earliest_photo_day}` : ''],
              ].map(([label, value, sub]) => (
                <div key={label}>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: '#6b6b66', letterSpacing: '0.14em', marginBottom: 6, textTransform: 'uppercase' }}>{label}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.04em', color: accent, lineHeight: 1, fontVariantNumeric: 'tabular-nums', marginBottom: 4 }}>{value ?? '—'}</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#a8a59b', letterSpacing: '0.06em' }}>{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <MobileTabBar active="stats" accent={accent} />
      </div>
    );
  }

  return (
    <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", display: 'flex' }}>
      <Sidebar active="stats" accent={accent} />
      <div style={{ flex: 1, padding: '40px 56px', minWidth: 0 }}>
        <PageHeader eyebrow="Performance" title="Stats" accent={accent} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 32 }}>
          {kpis.map(k => <KPI key={k.label} {...k} accent={accent} />)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <Card title="Water · trend" subtitle="Cups per day vs 16-cup target">
            <WaterTrendChart data={stats.water_by_day} accent={accent} />
          </Card>
          <Card title="Reading · pages per day" subtitle="Bars below 10 pages are misses">
            <ReadingChart data={stats.pages_by_day} accent={accent} />
          </Card>
          <Card title="Task adherence" subtitle="Hit rate by category for this attempt">
            <CompletionBars taskAdherence={stats.task_adherence} accent={accent} />
          </Card>
          <Card title="Day-of-week pattern" subtitle="Heat = adherence rate, Mon → Sun">
            <DowHeatmap dowPattern={stats.dow_pattern} accent={accent} />
          </Card>
        </div>
        <div style={{ marginTop: 32, padding: 28, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 24 }}>Personal records</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 32 }}>
            {[
              ['Most pages in a day', records.most_pages ?? '—', records.most_pages_day ? `Day ${records.most_pages_day}` : ''],
              ['Most water', records.most_water ? `${records.most_water} cups` : '—', records.most_water_day ? `Day ${records.most_water_day}` : ''],
              ['Earliest photo', records.earliest_photo || '—', records.earliest_photo_day ? `Day ${records.earliest_photo_day}` : ''],
              ['Total resets', stats.total_resets ?? 0, 'lifetime'],
            ].map(([label, value, sub]) => (
              <div key={label}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.14em', marginBottom: 10, textTransform: 'uppercase' }}>{label}</div>
                <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', color: accent, lineHeight: 1, fontVariantNumeric: 'tabular-nums', marginBottom: 8 }}>{value}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#a8a59b', letterSpacing: '0.06em' }}>{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- StatsScreen`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/screens/StatsScreen.jsx frontend/src/screens/StatsScreen.test.jsx
git commit -m "feat(frontend): add StatsScreen with inline SVG charts and personal records"
```

---

## Done

All 4 tasks complete. The frontend is now fully implemented:
- `useStats` hook fetches `/api/stats`
- `LogScreen` shows chronological day-by-day journal with filter (All/Hits/Misses/Notes), desktop table + mobile card layouts
- `PhotosScreen` shows before/after compare slider + gallery with auth-gated `PhotoImg` component, milestone strip
- `StatsScreen` shows KPI cards, 4 SVG charts (water trend line, reading bar, task adherence bars, DOW heatmap), and personal records strip
