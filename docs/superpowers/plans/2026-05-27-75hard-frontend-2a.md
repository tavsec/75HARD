# 75HARD Frontend — Part 2a: Routing, Hooks, Today & Grid Screens

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Prerequisite:** Complete Parts 1a and 1b before starting this plan.

**Goal:** Wire up React Router v6 with RequireAuth, implement useResponsive/useDay/useStats hooks, and build TodayScreen and GridScreen with full mobile + desktop responsive layouts.

**Architecture:** React Router v6 outlet-based auth guard. Screens use custom hooks for data fetching with optimistic updates. Responsive breakpoint < 720px = mobile (MobileTopBar + MobileTabBar) vs ≥ 720px = desktop (Sidebar). Navigation via useNavigate.

**Tech Stack:** React 18, React Router v6, Vitest + @testing-library/react

---

## Design system tokens
background #0a0a09, text #f4f1ea, muted #6b6b66, subtle #a8a59b, border #1a1a18, card-bg #0d0d0c, hover-bg #0f0f0e, active-nav-bg #141413, miss-red #3a1410. Fonts: Inter Tight (UI), JetBrains Mono (mono).

## API shapes

Day object:
```js
{ id, attempt_id, day_number, date, workout1: 0|1, workout2: 0|1, diet: 0|1, water_cups: 0-32, reading: 0|1, photo_path: string|null, photo_url: string|null, notes: string, pages_read: number, book: string, bonus_completions: [{bonus_task_id: number, done: 0|1}] }
```

Attempt object:
```js
{ id, user_id, start_date: 'YYYY-MM-DD', ended_at: null|string, reset_day: null|number, is_active: 1 }
```

---

### Task 1: App routing + RequireAuth + useResponsive hook

**Files:**
- Modify: `frontend/src/App.jsx`
- Create: `frontend/src/components/RequireAuth.jsx`
- Create: `frontend/src/hooks/useResponsive.js`
- Test: `frontend/src/components/RequireAuth.test.jsx`
- Test: `frontend/src/hooks/useResponsive.test.js`

Steps:

- [ ] **Step 1: Write RequireAuth test**

```jsx
// frontend/src/components/RequireAuth.test.jsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import RequireAuth from './RequireAuth';

function renderWithAuth(isLoggedIn) {
  if (isLoggedIn) {
    localStorage.setItem('75hard_user', JSON.stringify({ id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' }));
  } else {
    localStorage.clear();
  }
  return render(
    <MemoryRouter initialEntries={['/today']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/" element={<RequireAuth />}>
            <Route path="today" element={<div>Today Page</div>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

afterEach(() => localStorage.clear());

test('renders outlet when authenticated', () => {
  renderWithAuth(true);
  expect(screen.getByText('Today Page')).toBeInTheDocument();
});

test('redirects to /login when unauthenticated', () => {
  renderWithAuth(false);
  expect(screen.getByText('Login Page')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd frontend && npm test -- RequireAuth
```
Expected: `FAIL src/components/RequireAuth.test.jsx` — "Cannot find module './RequireAuth'"

- [ ] **Step 3: Write RequireAuth component**

```jsx
// frontend/src/components/RequireAuth.jsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function RequireAuth() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
```

- [ ] **Step 4: Write useResponsive test**

```js
// frontend/src/hooks/useResponsive.test.js
import { renderHook, act } from '@testing-library/react';
import { useResponsive } from './useResponsive.js';

test('returns isMobile=true when window width < 720', () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
  const { result } = renderHook(() => useResponsive());
  expect(result.current.isMobile).toBe(true);
});

test('returns isMobile=false when window width >= 720', () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1440 });
  const { result } = renderHook(() => useResponsive());
  expect(result.current.isMobile).toBe(false);
});

test('updates on resize', () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1440 });
  const { result } = renderHook(() => useResponsive());
  expect(result.current.isMobile).toBe(false);
  act(() => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
    window.dispatchEvent(new Event('resize'));
  });
  expect(result.current.isMobile).toBe(true);
});
```

- [ ] **Step 5: Write useResponsive hook**

```js
// frontend/src/hooks/useResponsive.js
import { useState, useEffect } from 'react';

export function useResponsive() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 720);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 720);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return { isMobile };
}
```

- [ ] **Step 6: Update App.jsx with full routing**

```jsx
// frontend/src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { AttemptProvider } from './context/AttemptContext.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import LoginScreen from './screens/LoginScreen.jsx';
import RegisterScreen from './screens/RegisterScreen.jsx';
import TodayScreen from './screens/TodayScreen.jsx';
import GridScreen from './screens/GridScreen.jsx';
import LogScreen from './screens/LogScreen.jsx';
import PhotosScreen from './screens/PhotosScreen.jsx';
import StatsScreen from './screens/StatsScreen.jsx';

export default function App() {
  return (
    <AuthProvider>
      <AttemptProvider>
        <Routes>
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/register" element={<RegisterScreen />} />
          <Route path="/" element={<RequireAuth />}>
            <Route index element={<Navigate to="/today" replace />} />
            <Route path="today" element={<TodayScreen />} />
            <Route path="grid" element={<GridScreen />} />
            <Route path="log" element={<LogScreen />} />
            <Route path="photos" element={<PhotosScreen />} />
            <Route path="stats" element={<StatsScreen />} />
          </Route>
        </Routes>
      </AttemptProvider>
    </AuthProvider>
  );
}
```

- [ ] **Step 7: Run tests to verify they pass**

```bash
cd frontend && npm test -- RequireAuth useResponsive
```
Expected: `PASS` for both

- [ ] **Step 8: Commit**

```bash
git add frontend/src/App.jsx frontend/src/components/RequireAuth.jsx frontend/src/components/RequireAuth.test.jsx frontend/src/hooks/useResponsive.js frontend/src/hooks/useResponsive.test.js
git commit -m "feat(frontend): add routing, RequireAuth, useResponsive"
```

---

### Task 2: useDay hook

**Files:**
- Create: `frontend/src/hooks/useDay.js`
- Test: `frontend/src/hooks/useDay.test.js`

- [ ] **Step 1: Write failing test**

```js
// frontend/src/hooks/useDay.test.js
import { renderHook, act, waitFor } from '@testing-library/react';
import { useDay } from './useDay.js';

vi.mock('../api/days.js', () => ({
  getDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 0, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  putDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 1, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  uploadPhoto: vi.fn().mockResolvedValue({ photo_url: '/api/photos/1/1/day_1.jpg' }),
}));

vi.mock('../api/bonusTasks.js', () => ({
  toggleCompletion: vi.fn().mockResolvedValue({}),
}));

test('load fetches day by number', async () => {
  const { result } = renderHook(() => useDay(1));
  await act(async () => { await result.current.load(); });
  expect(result.current.day).toMatchObject({ day_number: 1 });
});

test('updateDay optimistically updates state', async () => {
  const { result } = renderHook(() => useDay(1));
  await act(async () => { await result.current.load(); });
  await act(async () => { await result.current.updateDay({ workout1: 1 }); });
  const { putDay } = await import('../api/days.js');
  expect(putDay).toHaveBeenCalledWith(1, { workout1: 1 });
});
```

- [ ] **Step 2: Run to verify it fails**

```bash
cd frontend && npm test -- useDay
```
Expected: `FAIL` — "Cannot find module './useDay.js'"

- [ ] **Step 3: Write useDay hook**

```js
// frontend/src/hooks/useDay.js
import { useState, useCallback } from 'react';
import { getDay, putDay, uploadPhoto as apiUploadPhoto } from '../api/days.js';
import { toggleCompletion } from '../api/bonusTasks.js';

export function useDay(dayNumber, attemptId) {
  const [day, setDay] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!dayNumber) return;
    setLoading(true);
    try {
      const params = attemptId ? { attempt_id: attemptId } : {};
      const d = await getDay(dayNumber, params);
      setDay(d);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [dayNumber, attemptId]);

  const updateDay = useCallback(async (fields) => {
    setDay(prev => prev ? { ...prev, ...fields } : fields);
    try {
      const updated = await putDay(dayNumber, fields);
      setDay(updated);
    } catch (e) {
      setError(e);
      load();
    }
  }, [dayNumber, load]);

  const uploadDayPhoto = useCallback(async (file) => {
    try {
      const { photo_url } = await apiUploadPhoto(dayNumber, file);
      setDay(prev => prev ? { ...prev, photo_path: photo_url, photo_url } : null);
    } catch (e) {
      setError(e);
    }
  }, [dayNumber]);

  const toggleBonus = useCallback(async (bonusTaskId, done) => {
    setDay(prev => {
      if (!prev) return prev;
      const completions = [...(prev.bonus_completions || [])];
      const idx = completions.findIndex(c => c.bonus_task_id === bonusTaskId);
      if (idx >= 0) {
        completions[idx] = { ...completions[idx], done: done ? 1 : 0 };
      } else {
        completions.push({ bonus_task_id: bonusTaskId, done: done ? 1 : 0 });
      }
      return { ...prev, bonus_completions: completions };
    });
    try {
      await toggleCompletion(dayNumber, bonusTaskId, done);
    } catch (e) {
      setError(e);
      load();
    }
  }, [dayNumber, load]);

  return { day, loading, error, load, updateDay, uploadDayPhoto, toggleBonus };
}
```

- [ ] **Step 4: Run to verify it passes**

```bash
cd frontend && npm test -- useDay
```
Expected: `PASS src/hooks/useDay.test.js`

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks/useDay.js frontend/src/hooks/useDay.test.js
git commit -m "feat(frontend): add useDay hook"
```

---

### Task 3: TodayScreen

**Files:**
- Create: `frontend/src/screens/TodayScreen.jsx`
- Test: `frontend/src/screens/TodayScreen.test.jsx`

- [ ] **Step 1: Write failing test**

```jsx
// frontend/src/screens/TodayScreen.test.jsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AttemptProvider } from '../context/AttemptContext';
import TodayScreen from './TodayScreen';

vi.mock('../api/days.js', () => ({
  getDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 0, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  putDay: vi.fn().mockResolvedValue({ day_number: 1, workout1: 1, workout2: 0, diet: 0, water_cups: 0, reading: 0, photo_path: null, notes: '', pages_read: 0, book: '', bonus_completions: [] }),
  getDays: vi.fn().mockResolvedValue([]),
  uploadPhoto: vi.fn(),
}));

vi.mock('../api/bonusTasks.js', () => ({
  getBonusTasks: vi.fn().mockResolvedValue([]),
  addBonusTask: vi.fn(),
  deleteBonusTask: vi.fn(),
  toggleCompletion: vi.fn(),
}));

vi.mock('../context/AttemptContext.jsx', () => ({
  useAttempt: () => ({ attempt: { id: 1, start_date: new Date().toISOString().slice(0, 10), is_active: 1 }, loading: false }),
  AttemptProvider: ({ children }) => children,
}));

beforeEach(() => {
  localStorage.setItem('75hard_user', JSON.stringify({ id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' }));
  localStorage.setItem('75hard_access', 'fake-token');
});
afterEach(() => localStorage.clear());

function renderToday() {
  return render(
    <MemoryRouter initialEntries={['/today']}>
      <AuthProvider><TodayScreen /></AuthProvider>
    </MemoryRouter>
  );
}

test('renders all 6 required task labels', async () => {
  renderToday();
  await waitFor(() => expect(screen.getByText('Workout 1')).toBeInTheDocument());
  expect(screen.getByText('Workout 2')).toBeInTheDocument();
  expect(screen.getByText('Diet')).toBeInTheDocument();
  expect(screen.getByText('Water')).toBeInTheDocument();
  expect(screen.getByText('Reading')).toBeInTheDocument();
  expect(screen.getByText('Progress photo')).toBeInTheDocument();
});

test('calls putDay when binary task toggled', async () => {
  renderToday();
  await waitFor(() => screen.getByText('Workout 1'));
  const buttons = screen.getAllByRole('button');
  await userEvent.click(buttons[0]);
  const { putDay } = await import('../api/days.js');
  await waitFor(() => expect(putDay).toHaveBeenCalled());
});
```

- [ ] **Step 2: Run to verify it fails**

```bash
cd frontend && npm test -- TodayScreen
```
Expected: `FAIL` — "Cannot find module './TodayScreen'"

- [ ] **Step 3: Write TodayScreen**

```jsx
// frontend/src/screens/TodayScreen.jsx
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useAttempt } from '../hooks/useActiveAttempt.js';
import { useDay } from '../hooks/useDay.js';
import { useResponsive } from '../hooks/useResponsive.js';
import { getBonusTasks, addBonusTask, deleteBonusTask } from '../api/bonusTasks.js';
import { getDays } from '../api/days.js';
import Sidebar from '../components/Sidebar.jsx';
import MobileTopBar from '../components/MobileTopBar.jsx';
import MobileTabBar from '../components/MobileTabBar.jsx';
import DayCounter from '../components/DayCounter.jsx';
import Stat from '../components/Stat.jsx';
import BinaryTask from '../components/BinaryTask.jsx';
import WaterTask from '../components/WaterTask.jsx';
import PhotoTask from '../components/PhotoTask.jsx';
import CovenantBanner from '../components/CovenantBanner.jsx';
import BonusBlock from '../components/BonusBlock.jsx';
import NotesBlock from '../components/NotesBlock.jsx';
import StreakGrid from '../components/StreakGrid.jsx';

const TASK_DEFS = [
  { id: 'workout1', label: 'Workout 1', sub: '45 min', kind: 'binary' },
  { id: 'workout2', label: 'Workout 2', sub: '45 min · outdoors', kind: 'binary' },
  { id: 'diet', label: 'Diet', sub: 'no alcohol · no cheats', kind: 'binary' },
  { id: 'water', label: 'Water', sub: '1 gallon · 16 cups', kind: 'counter', target: 16 },
  { id: 'reading', label: 'Reading', sub: '10 pages · nonfiction', kind: 'binary' },
  { id: 'photo', label: 'Progress photo', sub: 'daily', kind: 'photo' },
];

function getDayNumber(startDate) {
  return Math.min(75, Math.max(1, Math.floor((Date.now() - new Date(startDate).getTime()) / 86400000) + 1));
}

export default function TodayScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const accent = user?.accent || '#22C55E';
  const { attempt } = useAttempt();
  const { isMobile } = useResponsive();

  const dayNumber = attempt ? getDayNumber(attempt.start_date) : 1;
  const { day, load, updateDay, uploadDayPhoto, toggleBonus } = useDay(dayNumber);

  const [allDays, setAllDays] = useState([]);
  const [bonusTasks, setBonusTasks] = useState([]);
  const [bonusDraft, setBonusDraft] = useState('');
  const notesTimer = useRef(null);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    getBonusTasks().then(setBonusTasks).catch(console.error);
  }, []);
  useEffect(() => {
    getDays().then(days => setAllDays(days || [])).catch(console.error);
  }, []);

  const handleToggle = (id) => updateDay({ [id]: day?.[id] ? 0 : 1 });
  const handleWaterInc = () => updateDay({ water_cups: Math.min(32, (day?.water_cups || 0) + 1) });
  const handleWaterDec = () => updateDay({ water_cups: Math.max(0, (day?.water_cups || 0) - 1) });
  const handlePhoto = (e) => { if (e.target.files?.[0]) uploadDayPhoto(e.target.files[0]); };
  const handleNotes = useCallback((val) => {
    updateDay({ notes: val });
    clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(() => updateDay({ notes: val }), 800);
  }, [updateDay]);

  const d = day || {};
  const completedCount = (d.workout1 ? 1 : 0) + (d.workout2 ? 1 : 0) + (d.diet ? 1 : 0) + ((d.water_cups || 0) >= 16 ? 1 : 0) + (d.reading ? 1 : 0) + (d.photo_path ? 1 : 0);
  const allDone = completedCount === 6;

  const bonusItemsWithDone = bonusTasks.map(t => ({
    ...t,
    done: !!(d.bonus_completions || []).find(c => c.bonus_task_id === t.id && c.done),
  }));
  const bonusDoneCount = bonusItemsWithDone.filter(b => b.done).length;

  const streakDays = allDays.map(dd => ({
    day_number: dd.day_number,
    completed: !!(dd.workout1 && dd.workout2 && dd.diet && (dd.water_cups || 0) >= 16 && dd.reading && dd.photo_path),
    is_today: dd.day_number === dayNumber,
    is_missed: dd.day_number < dayNumber && !(dd.workout1 && dd.workout2 && dd.diet && (dd.water_cups || 0) >= 16 && dd.reading && dd.photo_path),
  }));

  const handleNavDesktop = (key) => navigate(`/${key}`);
  const handleNavMobile = (key) => navigate(`/${key}`);

  const taskListEl = (compact) => (
    <div style={{ border: '1px solid #1a1a18', background: '#0d0d0c' }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid #1a1a18', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase' }}>
          Today · {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: completedCount === 6 ? accent : '#a8a59b', letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' }}>
          {completedCount}/6
        </div>
      </div>
      {TASK_DEFS.map(t => {
        if (t.kind === 'binary') return <BinaryTask key={t.id} task={t} checked={!!d[t.id]} onToggle={() => handleToggle(t.id)} accent={accent} />;
        if (t.kind === 'counter') return <WaterTask key={t.id} task={t} value={d.water_cups || 0} onInc={handleWaterInc} onDec={handleWaterDec} accent={accent} compact={compact} />;
        if (t.kind === 'photo') return <PhotoTask key={t.id} task={t} photo={!!d.photo_path} onUpload={handlePhoto} accent={accent} />;
        return null;
      })}
      <CovenantBanner accent={accent} allDone={allDone} />
    </div>
  );

  if (isMobile) {
    return (
      <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", paddingBottom: 80, position: 'relative' }}>
        <MobileTopBar accent={accent} day={dayNumber} />
        <div style={{ padding: '32px 24px 24px' }}>
          <DayCounter day={dayNumber} total={75} isMobile accent={accent} />
        </div>
        <div style={{ padding: '0 24px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Stat label="Streak" value={String(allDays.filter(d => d.completed).length)} unit="DAYS" accent={accent} />
          <Stat label="Resets" value="0" unit="MISS" accent={accent} />
        </div>
        <div style={{ padding: '0 24px 24px' }}>{taskListEl(true)}</div>
        <div style={{ padding: '0 24px 24px' }}>
          <BonusBlock items={bonusItemsWithDone} draft={bonusDraft} setDraft={setBonusDraft}
            onToggle={(id) => { const t = bonusItemsWithDone.find(b => b.id === id); toggleBonus(id, !t?.done); }}
            onAdd={async () => { const t = await addBonusTask(bonusDraft.trim()); setBonusTasks(prev => [...prev, t]); setBonusDraft(''); }}
            onRemove={async (id) => { await deleteBonusTask(id); setBonusTasks(prev => prev.filter(t => t.id !== id)); }}
            accent={accent} doneCount={bonusDoneCount} />
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <NotesBlock value={d.notes || ''} onChange={handleNotes} accent={accent} />
        </div>
        <div style={{ padding: '0 24px 32px' }}>
          <StreakGrid days={streakDays} currentDay={dayNumber} isMobile accent={accent} />
        </div>
        <MobileTabBar active="today" accent={accent} onNavigate={handleNavMobile} />
      </div>
    );
  }

  return (
    <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100vh', fontFamily: "'Inter Tight', system-ui, sans-serif", display: 'flex' }}>
      <Sidebar active="today" accent={accent} onNavigate={handleNavDesktop} />
      <div style={{ flex: 1, padding: '40px 56px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignContent: 'start' }}>
        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 40 }}>
          <DayCounter day={dayNumber} total={75} accent={accent} />
          <div style={{ display: 'flex', gap: 12 }}>
            <Stat label="Streak" value={String(allDays.filter(d => d.completed).length)} unit="DAYS" accent={accent} />
            <Stat label="Resets" value="0" unit="MISS" accent={accent} />
            <Stat label="Done" value={`${completedCount}/6`} unit="TODAY" accent={accent} />
          </div>
        </div>
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 14 }}>Daily covenant</div>
          {taskListEl(false)}
          <div style={{ height: 32 }} />
          <BonusBlock items={bonusItemsWithDone} draft={bonusDraft} setDraft={setBonusDraft}
            onToggle={(id) => { const t = bonusItemsWithDone.find(b => b.id === id); toggleBonus(id, !t?.done); }}
            onAdd={async () => { const t = await addBonusTask(bonusDraft.trim()); setBonusTasks(prev => [...prev, t]); setBonusDraft(''); }}
            onRemove={async (id) => { await deleteBonusTask(id); setBonusTasks(prev => prev.filter(t => t.id !== id)); }}
            accent={accent} doneCount={bonusDoneCount} />
          <div style={{ height: 32 }} />
          <NotesBlock value={d.notes || ''} onChange={handleNotes} accent={accent} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          <StreakGrid days={streakDays} currentDay={dayNumber} accent={accent} />
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 14 }}>Recent photos</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
              {allDays.slice(-6).reverse().map(dd => (
                <div key={dd.day_number} style={{ aspectRatio: '3/4', background: 'linear-gradient(135deg, #141413, #1a1a18)', border: '1px solid #1a1a18', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(45deg, transparent 0 8px, rgba(255,255,255,0.02) 8px 9px)' }} />
                  <div style={{ position: 'absolute', bottom: 6, left: 8, fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: '#6b6b66', letterSpacing: '0.08em' }}>D{String(dd.day_number).padStart(2, '0')}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run to verify it passes**

```bash
cd frontend && npm test -- TodayScreen
```
Expected: `PASS src/screens/TodayScreen.test.jsx`

- [ ] **Step 5: Commit**

```bash
git add frontend/src/screens/TodayScreen.jsx frontend/src/screens/TodayScreen.test.jsx
git commit -m "feat(frontend): add TodayScreen"
```

---

### Task 4: GridScreen

**Files:**
- Create: `frontend/src/screens/GridScreen.jsx`
- Test: `frontend/src/screens/GridScreen.test.jsx`

- [ ] **Step 1: Write failing test**

```jsx
// frontend/src/screens/GridScreen.test.jsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import GridScreen from './GridScreen';

vi.mock('../api/days.js', () => ({
  getDays: vi.fn().mockResolvedValue([
    { day_number: 1, workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1, photo_path: 'x', notes: 'Great day', pages_read: 12, book: 'Deep Work', bonus_completions: [] },
  ]),
}));

vi.mock('../context/AttemptContext.jsx', () => ({
  useAttempt: () => ({ attempt: { id: 1, start_date: '2026-04-26', is_active: 1 }, loading: false }),
  AttemptProvider: ({ children }) => children,
}));

beforeEach(() => {
  localStorage.setItem('75hard_user', JSON.stringify({ id: 1, email: 'a@b.com', username: 'alice', accent: '#22C55E' }));
});
afterEach(() => localStorage.clear());

function renderGrid() {
  return render(<MemoryRouter><AuthProvider><GridScreen /></AuthProvider></MemoryRouter>);
}

test('renders The Grid heading', async () => {
  renderGrid();
  await waitFor(() => expect(screen.getByText('The Grid')).toBeInTheDocument());
});

test('renders 75 grid cells', async () => {
  renderGrid();
  await waitFor(() => screen.getByText('The Grid'));
  const cells = screen.getAllByRole('button').filter(b => /^\d+$/.test(b.textContent?.trim() || ''));
  expect(cells.length).toBeGreaterThanOrEqual(75);
});
```

- [ ] **Step 2: Run to verify it fails**

```bash
cd frontend && npm test -- GridScreen
```
Expected: `FAIL` — "Cannot find module './GridScreen'"

- [ ] **Step 3: Write GridScreen**

```jsx
// frontend/src/screens/GridScreen.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useAttempt } from '../hooks/useActiveAttempt.js';
import { useResponsive } from '../hooks/useResponsive.js';
import { getDays } from '../api/days.js';
import Sidebar from '../components/Sidebar.jsx';
import MobileTopBar from '../components/MobileTopBar.jsx';
import MobileTabBar from '../components/MobileTabBar.jsx';
import Pill from '../components/Pill.jsx';

function getDayNumber(startDate) {
  return Math.min(75, Math.max(1, Math.floor((Date.now() - new Date(startDate).getTime()) / 86400000) + 1));
}

function isComplete(d) {
  return !!(d.workout1 && d.workout2 && d.diet && (d.water_cups || 0) >= 16 && d.reading && d.photo_path);
}

function GridCell({ dayNum, entry, isToday, selected, onClick, accent }) {
  let bg = '#0d0d0c', border = '1px solid #1a1a18', textColor = '#3a3a37';
  const complete = entry && isComplete(entry);
  const missed = entry && !isComplete(entry) && !isToday;
  if (complete) { bg = accent; border = 'none'; textColor = '#0a0a09'; }
  else if (missed && entry) { bg = '#3a1410'; border = 'none'; textColor = '#f4f1ea'; }
  else if (isToday) { bg = 'transparent'; border = `2px solid ${accent}`; textColor = accent; }
  return (
    <button onClick={onClick} style={{ aspectRatio: '1', background: bg, border, outline: selected ? `2px solid ${accent}` : 'none', outlineOffset: 3, cursor: 'pointer', position: 'relative', padding: 0, color: textColor, fontFamily: "'JetBrains Mono', monospace", fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-start', transition: 'outline 120ms ease' }}>
      <span style={{ padding: '8px 0 0 10px', letterSpacing: '0.02em' }}>{String(dayNum).padStart(2, '0')}</span>
      {isToday && <div style={{ position: 'absolute', bottom: 8, right: 8, fontSize: 8, letterSpacing: '0.16em', color: accent }}>NOW</div>}
    </button>
  );
}

function Inspector({ dayNum, entry, isToday, isFuture, currentDay, accent }) {
  const complete = entry && isComplete(entry);
  return (
    <div style={{ border: '1px solid #1a1a18', background: '#0d0d0c', padding: 24 }}>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 8 }}>
        {isFuture ? 'FUTURE' : isToday ? 'IN PROGRESS' : complete ? 'COMPLETE' : entry ? 'MISS' : 'NO DATA'}
      </div>
      <div style={{ fontSize: 48, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 0.9, color: '#f4f1ea', marginBottom: 4 }}>Day {String(dayNum).padStart(2, '0')}</div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#a8a59b', letterSpacing: '0.06em', marginBottom: 24 }}>{entry?.date || '—'}</div>
      {isFuture ? (
        <div style={{ padding: 16, border: '1px dashed #2a2a28', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.04em', lineHeight: 1.6 }}>
          Locked. {dayNum - currentDay} days from today. Win today.
        </div>
      ) : entry ? (
        <>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 14 }}>Tasks</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
            {[['Workout 1', entry.workout1],['Workout 2', entry.workout2],['Diet', entry.diet],[`Water · ${entry.water_cups}/16`, (entry.water_cups||0)>=16],['Reading', entry.reading],['Photo', !!entry.photo_path]].map(([label, done]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: done ? '#f4f1ea' : '#6b6b66' }}>
                <div style={{ width: 14, height: 14, borderRadius: 3, background: done ? accent : 'transparent', border: done ? 'none' : '1.5px solid #2a2a28', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {done && <svg width="8" height="6" viewBox="0 0 14 10" fill="none"><path d="M1 5L5 9L13 1" stroke="#0a0a09" strokeWidth="3" strokeLinecap="square" /></svg>}
                </div>
                {label}
              </div>
            ))}
          </div>
          {entry.book && <><div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 14 }}>Reading</div><div style={{ fontSize: 14, color: '#f4f1ea', marginBottom: 4 }}>{entry.book}</div><div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em', marginBottom: 24 }}>{entry.pages_read} pages</div></>}
          {entry.notes && <><div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 14 }}>Note</div><div style={{ padding: 14, border: '1px solid #1a1a18', background: '#0a0a09', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#a8a59b', lineHeight: 1.6 }}>"{entry.notes}"</div></>}
        </>
      ) : (
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66' }}>No data for this day.</div>
      )}
    </div>
  );
}

export default function GridScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const accent = user?.accent || '#22C55E';
  const { attempt } = useAttempt();
  const { isMobile } = useResponsive();
  const [days, setDays] = useState([]);
  const [selected, setSelected] = useState(null);

  const currentDay = attempt ? getDayNumber(attempt.start_date) : 1;

  useEffect(() => {
    if (selected === null) setSelected(currentDay);
  }, [currentDay, selected]);

  useEffect(() => {
    getDays().then(d => setDays(d || [])).catch(console.error);
  }, []);

  const selectedEntry = days.find(d => d.day_number === selected);
  const isFuture = selected > currentDay;
  const isToday = selected === currentDay;

  const statsStrip = [
    ['Current streak', String(days.filter(isComplete).length), 'days'],
    ['Longest streak', String(days.filter(isComplete).length), 'days'],
    ['Total resets', '0', 'miss'],
    ['Days left', String(75 - currentDay), 'to go'],
  ];

  const gridCols = isMobile ? 5 : 15;

  if (isMobile) {
    return (
      <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", paddingBottom: 80, position: 'relative' }}>
        <MobileTopBar accent={accent} day={currentDay} />
        <div style={{ padding: '24px 24px 24px' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 10 }}>Attempt 01 · The Grid</div>
          <div style={{ fontFamily: "'Inter Tight', system-ui, sans-serif", fontSize: 44, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', lineHeight: 0.95 }}>The Grid</div>
        </div>
        <div style={{ padding: '0 24px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {statsStrip.map(([l, v, u]) => (
            <div key={l} style={{ padding: '16px 18px', border: '1px solid #1a1a18', background: '#0d0d0c' }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 8 }}>{l}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', color: '#f4f1ea', fontVariantNumeric: 'tabular-nums' }}>{v}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.06em' }}>{u.toUpperCase()}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '0 24px 24px', display: 'grid', gridTemplateColumns: `repeat(${gridCols}, 1fr)`, gap: 6 }}>
          {Array.from({ length: 75 }).map((_, i) => {
            const dn = i + 1;
            const entry = days.find(d => d.day_number === dn);
            return <GridCell key={dn} dayNum={dn} entry={entry} isToday={dn === currentDay} selected={dn === selected} onClick={() => setSelected(dn)} accent={accent} />;
          })}
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <Inspector dayNum={selected || currentDay} entry={selectedEntry} isToday={isToday} isFuture={isFuture} currentDay={currentDay} accent={accent} />
        </div>
        <MobileTabBar active="grid" accent={accent} onNavigate={(k) => navigate(`/${k}`)} />
      </div>
    );
  }

  return (
    <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100vh', fontFamily: "'Inter Tight', system-ui, sans-serif", display: 'flex' }}>
      <Sidebar active="grid" accent={accent} onNavigate={(k) => navigate(`/${k}`)} />
      <div style={{ flex: 1, padding: '40px 56px', minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: 32, borderBottom: '1px solid #1a1a18', marginBottom: 32, gap: 32 }}>
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>Attempt 01 · started {attempt?.start_date || '—'}</div>
            <div style={{ fontFamily: "'Inter Tight', system-ui, sans-serif", fontSize: 64, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', lineHeight: 0.9 }}>The Grid</div>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <Pill accent={accent} tone="accent">Day {currentDay} / 75</Pill>
            <Pill>0 resets</Pill>
            <Pill>{75 - currentDay} days left</Pill>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 40, alignItems: 'start' }}>
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${gridCols}, 1fr)`, gap: 8 }}>
              {Array.from({ length: 75 }).map((_, i) => {
                const dn = i + 1;
                const entry = days.find(d => d.day_number === dn);
                return <GridCell key={dn} dayNum={dn} entry={entry} isToday={dn === currentDay} selected={dn === selected} onClick={() => setSelected(dn)} accent={accent} />;
              })}
            </div>
          </div>
          <Inspector dayNum={selected || currentDay} entry={selectedEntry} isToday={isToday} isFuture={isFuture} currentDay={currentDay} accent={accent} />
        </div>
        <div style={{ marginTop: 40, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {statsStrip.map(([label, value, unit]) => (
            <div key={label} style={{ padding: '20px 22px', border: '1px solid #1a1a18', background: '#0d0d0c' }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 10 }}>{label}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: '#f4f1ea', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{unit}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run to verify it passes**

```bash
cd frontend && npm test -- GridScreen
```
Expected: `PASS src/screens/GridScreen.test.jsx`

- [ ] **Step 5: Commit**

```bash
git add frontend/src/screens/GridScreen.jsx frontend/src/screens/GridScreen.test.jsx
git commit -m "feat(frontend): add GridScreen"
```
