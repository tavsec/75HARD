# 75HARD Frontend — Part 1b: Shared UI Components

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Prerequisite:** Complete Part 1a before starting this plan.

**Goal:** Implement all 16 shared UI components that screens will compose. Every component uses inline styles matching the design system exactly.

**Architecture:** Pure presentational React components. No CSS files — all styles inline. Design system tokens: bg=#0a0a09, text=#f4f1ea, muted=#6b6b66, subtle=#a8a59b, border=#1a1a18, card-bg=#0d0d0c, hover-bg=#0f0f0e, active-nav-bg=#141413, miss-red=#3a1410. Fonts: Inter Tight (UI), JetBrains Mono (mono labels).

**Tech Stack:** React 18, Vitest + @testing-library/react

---

### Task 1: CheckGlyph

**Files:** `frontend/src/components/CheckGlyph.jsx` + `frontend/src/components/CheckGlyph.test.jsx`

- [ ] **Step 1: Write the failing test `frontend/src/components/CheckGlyph.test.jsx`**

```jsx
import { render } from '@testing-library/react';
import CheckGlyph from './CheckGlyph';

test('unchecked: transparent bg, no svg', () => {
  const { container } = render(<CheckGlyph checked={false} accent="#22C55E" />);
  expect(container.firstChild.style.background).toBe('transparent');
  expect(container.querySelector('svg')).toBeNull();
});

test('checked: accent bg, svg checkmark present', () => {
  const { container } = render(<CheckGlyph checked={true} accent="#22C55E" />);
  expect(container.firstChild.style.background).toBe('#22C55E');
  expect(container.querySelector('path')).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- CheckGlyph`

Expected: FAIL — "Cannot find module './CheckGlyph'"

- [ ] **Step 3: Write `frontend/src/components/CheckGlyph.jsx`**

```jsx
export default function CheckGlyph({ checked, accent }) {
  return (
    <div style={{
      width: 28, height: 28, borderRadius: 6,
      border: checked ? `1.5px solid ${accent}` : '1.5px solid #2a2a28',
      background: checked ? accent : 'transparent',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0, transition: 'all 140ms ease',
    }}>
      {checked && (
        <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
          <path d="M1 5L5 9L13 1" stroke="#0a0a09" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter" />
        </svg>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- CheckGlyph`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/CheckGlyph.jsx frontend/src/components/CheckGlyph.test.jsx
git commit -m "feat(frontend): add CheckGlyph component"
```

---

### Task 2: WaterDots

**Files:** `frontend/src/components/WaterDots.jsx` + `frontend/src/components/WaterDots.test.jsx`

- [ ] **Step 1: Write the failing test `frontend/src/components/WaterDots.test.jsx`**

```jsx
import { render } from '@testing-library/react';
import WaterDots from './WaterDots';

test('renders 16 dots by default', () => {
  const { container } = render(<WaterDots value={8} accent="#22C55E" />);
  expect(container.firstChild.children.length).toBe(16);
});

test('renders target number of dots', () => {
  const { container } = render(<WaterDots value={3} target={8} accent="#22C55E" />);
  expect(container.firstChild.children.length).toBe(8);
});

test('filled dots have accent background', () => {
  const { container } = render(<WaterDots value={4} target={8} accent="#22C55E" />);
  const dots = container.firstChild.children;
  expect(dots[0].style.background).toBe('#22C55E');
  expect(dots[4].style.background).toBe('#1a1a18');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- WaterDots`

Expected: FAIL — "Cannot find module './WaterDots'"

- [ ] **Step 3: Write `frontend/src/components/WaterDots.jsx`**

```jsx
export default function WaterDots({ value, target = 16, accent, compact = false }) {
  const cols = compact ? 8 : 16;
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gap: compact ? 4 : 6,
      flex: 1,
    }}>
      {Array.from({ length: target }).map((_, i) => {
        const filled = i < value;
        return (
          <div key={i} style={{
            height: compact ? 10 : 12,
            borderRadius: 2,
            background: filled ? accent : '#1a1a18',
            border: filled ? 'none' : '1px solid #242421',
            transition: 'background 160ms ease',
          }} />
        );
      })}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- WaterDots`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/WaterDots.jsx frontend/src/components/WaterDots.test.jsx
git commit -m "feat(frontend): add WaterDots component"
```

---

### Task 3: Pill

**Files:** `frontend/src/components/Pill.jsx` + `frontend/src/components/Pill.test.jsx`

- [ ] **Step 1: Write the failing test `frontend/src/components/Pill.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import Pill from './Pill';

test('renders children text', () => {
  render(<Pill tone="muted">Hit</Pill>);
  expect(screen.getByText('Hit')).toBeInTheDocument();
});

test('muted tone: color #a8a59b', () => {
  const { container } = render(<Pill tone="muted">Hit</Pill>);
  expect(container.firstChild.style.color).toBe('rgb(168, 165, 155)');
});

test('danger tone: color #d97757', () => {
  const { container } = render(<Pill tone="danger">Miss</Pill>);
  expect(container.firstChild.style.color).toBe('rgb(217, 119, 87)');
});

test('accent tone: color equals accent prop', () => {
  const { container } = render(<Pill tone="accent" accent="#22C55E">Live</Pill>);
  expect(container.firstChild.style.color).toBe('#22C55E');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- Pill`

Expected: FAIL — "Cannot find module './Pill'"

- [ ] **Step 3: Write `frontend/src/components/Pill.jsx`**

```jsx
export default function Pill({ children, accent, tone = 'muted' }) {
  const styles = {
    muted:  { color: '#a8a59b', borderColor: '#2a2a28', background: 'transparent' },
    accent: { color: accent,    borderColor: accent,    background: `${accent}15` },
    danger: { color: '#d97757', borderColor: '#3a1410', background: '#1a0a08' },
  }[tone];
  return (
    <span style={{
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 10, letterSpacing: '0.12em',
      padding: '4px 8px',
      border: `1px solid ${styles.borderColor}`,
      color: styles.color,
      background: styles.background,
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
      display: 'inline-block',
    }}>{children}</span>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- Pill`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/Pill.jsx frontend/src/components/Pill.test.jsx
git commit -m "feat(frontend): add Pill component"
```

---

### Task 4: Stat

**Files:** `frontend/src/components/Stat.jsx` + `frontend/src/components/Stat.test.jsx`

- [ ] **Step 1: Write the failing test `frontend/src/components/Stat.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import Stat from './Stat';

test('renders label and value', () => {
  render(<Stat label="Streak" value="31" unit="DAYS" accent="#22C55E" />);
  expect(screen.getByText('Streak')).toBeInTheDocument();
  expect(screen.getByText('31')).toBeInTheDocument();
  expect(screen.getByText('DAYS')).toBeInTheDocument();
});

test('renders without unit', () => {
  render(<Stat label="Done" value="4/6" accent="#22C55E" />);
  expect(screen.getByText('4/6')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- Stat`

Expected: FAIL — "Cannot find module './Stat'"

- [ ] **Step 3: Write `frontend/src/components/Stat.jsx`**

```jsx
export default function Stat({ label, value, unit, accent }) {
  return (
    <div style={{ padding: '20px 22px', border: '1px solid #1a1a18', background: '#0d0d0c' }}>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 10 }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: '#f4f1ea', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </div>
        {unit && (
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em' }}>
            {unit}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- Stat`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/Stat.jsx frontend/src/components/Stat.test.jsx
git commit -m "feat(frontend): add Stat component"
```

---

### Task 5: DayCounter

**Files:** `frontend/src/components/DayCounter.jsx` + `frontend/src/components/DayCounter.test.jsx`

- [ ] **Step 1: Write the failing test `frontend/src/components/DayCounter.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import DayCounter from './DayCounter';

test('displays day number padded to 2 digits', () => {
  render(<DayCounter day={7} total={75} accent="#22C55E" />);
  expect(screen.getByText('07')).toBeInTheDocument();
});

test('displays correct progress text', () => {
  render(<DayCounter day={15} total={75} accent="#22C55E" />);
  expect(screen.getByText('20% COMPLETE')).toBeInTheDocument();
  expect(screen.getByText('60 DAYS LEFT')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- DayCounter`

Expected: FAIL — "Cannot find module './DayCounter'"

- [ ] **Step 3: Write `frontend/src/components/DayCounter.jsx`**

```jsx
export default function DayCounter({ day, total = 75, isMobile = false, accent }) {
  const pct = (day / total) * 100;
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 8 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase' }}>Day</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66' }}>{String(day).padStart(2, '0')} / {total}</div>
      </div>
      <div style={{ fontSize: isMobile ? 96 : 144, fontWeight: 700, letterSpacing: '-0.06em', lineHeight: 0.85, color: '#f4f1ea', fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
        {String(day).padStart(2, '0')}
      </div>
      <div style={{ marginTop: 16, height: 2, background: '#1a1a18', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: accent, transition: 'width 400ms ease' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.1em' }}>
        <span>{Math.round(pct)}% COMPLETE</span>
        <span>{total - day} DAYS LEFT</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npm test -- DayCounter`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/DayCounter.jsx frontend/src/components/DayCounter.test.jsx
git commit -m "feat(frontend): add DayCounter component"
```

---

### Task 6: Sidebar + MobileTopBar + MobileTabBar + PageHeader

**Files:** One file + test per component — 4 components in this task.

- [ ] **Step 1: Write the failing test `frontend/src/components/Sidebar.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sidebar from './Sidebar';

test('renders brand logo', () => {
  render(<Sidebar active="today" accent="#22C55E" onNavigate={() => {}} />);
  expect(screen.getByText('75')).toBeInTheDocument();
  expect(screen.getByText('HARD')).toBeInTheDocument();
});

test('active nav item highlighted', () => {
  const { container } = render(<Sidebar active="grid" accent="#22C55E" onNavigate={() => {}} />);
  const items = container.querySelectorAll('nav > div');
  const gridItem = Array.from(items).find(el => el.textContent === 'THE GRID');
  expect(gridItem.style.color).toBe('rgb(244, 241, 234)');
});

test('calls onNavigate when item clicked', async () => {
  const onNavigate = vi.fn();
  render(<Sidebar active="today" accent="#22C55E" onNavigate={onNavigate} />);
  await userEvent.click(screen.getByText('LOG'));
  expect(onNavigate).toHaveBeenCalledWith('log');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- Sidebar`

Expected: FAIL — "Cannot find module './Sidebar'"

- [ ] **Step 3: Write `frontend/src/components/Sidebar.jsx`**

```jsx
const NAV_ITEMS = [
  { key: 'today', label: 'Today' },
  { key: 'grid', label: 'The Grid' },
  { key: 'log', label: 'Log' },
  { key: 'photos', label: 'Photos' },
  { key: 'stats', label: 'Stats' },
];

export default function Sidebar({ active, accent, onNavigate }) {
  return (
    <div style={{ width: 220, borderRight: '1px solid #1a1a18', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 32, flexShrink: 0, alignSelf: 'stretch' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 28, height: 28, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: '#0a0a09' }}>75</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, letterSpacing: '0.16em' }}>HARD</div>
      </div>
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map(({ key, label }) => {
          const isActive = key === active;
          return (
            <div key={key} onClick={() => onNavigate(key)} style={{ padding: '10px 14px', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: isActive ? '#f4f1ea' : '#6b6b66', background: isActive ? '#141413' : 'transparent', borderLeft: isActive ? `2px solid ${accent}` : '2px solid transparent', cursor: 'pointer' }}>
              {label.toUpperCase()}
            </div>
          );
        })}
      </nav>
      <div style={{ marginTop: 'auto' }}>
        <div style={{ padding: 16, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 8 }}>THE RULES</div>
          <div style={{ fontSize: 11, color: '#a8a59b', lineHeight: 1.5 }}>Miss one task. Start over. No exceptions.</div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Write the failing test `frontend/src/components/MobileTabBar.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MobileTabBar from './MobileTabBar';

test('renders 5 tab items', () => {
  render(<MobileTabBar active="today" accent="#22C55E" onNavigate={() => {}} />);
  expect(screen.getByText('TODAY')).toBeInTheDocument();
  expect(screen.getByText('GRID')).toBeInTheDocument();
  expect(screen.getByText('STATS')).toBeInTheDocument();
});

test('calls onNavigate on tab click', async () => {
  const onNavigate = vi.fn();
  render(<MobileTabBar active="today" accent="#22C55E" onNavigate={onNavigate} />);
  await userEvent.click(screen.getByText('GRID'));
  expect(onNavigate).toHaveBeenCalledWith('grid');
});
```

- [ ] **Step 5: Write `frontend/src/components/MobileTabBar.jsx`**

```jsx
const TAB_ITEMS = [
  { key: 'today', label: 'TODAY' },
  { key: 'grid', label: 'GRID' },
  { key: 'log', label: 'LOG' },
  { key: 'photos', label: 'PHOTOS' },
  { key: 'stats', label: 'STATS' },
];

export default function MobileTabBar({ active, accent, onNavigate }) {
  return (
    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: '#0a0a09', borderTop: '1px solid #1a1a18', padding: '12px 16px 24px', display: 'flex', justifyContent: 'space-around', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.12em' }}>
      {TAB_ITEMS.map(({ key, label }) => {
        const isActive = key === active;
        return (
          <div key={key} onClick={() => onNavigate(key)} style={{ padding: '8px 4px', color: isActive ? accent : '#6b6b66', borderTop: isActive ? `1.5px solid ${accent}` : '1.5px solid transparent', marginTop: -12, paddingTop: 12, cursor: 'pointer' }}>
            {label}
          </div>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 6: Write the failing test `frontend/src/components/MobileTopBar.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import MobileTopBar from './MobileTopBar';

test('renders brand and day number', () => {
  render(<MobileTopBar accent="#22C55E" day={32} />);
  expect(screen.getByText('HARD')).toBeInTheDocument();
  expect(screen.getByText(/DAY 32/)).toBeInTheDocument();
});
```

- [ ] **Step 7: Write `frontend/src/components/MobileTopBar.jsx`**

```jsx
export default function MobileTopBar({ accent, day = 1 }) {
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 24px 0', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#a8a59b' }}>
        <span>9:41</span><span>●●● ◐ 87%</span>
      </div>
      <div style={{ padding: '18px 24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 24, height: 24, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, color: '#0a0a09' }}>75</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: '0.16em', color: '#f4f1ea' }}>HARD</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.12em', color: '#6b6b66', marginLeft: 8 }}>· DAY {String(day).padStart(2, '0')}</div>
        </div>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#1a1a18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#a8a59b' }}>AT</div>
      </div>
    </>
  );
}
```

- [ ] **Step 8: Write the failing test `frontend/src/components/PageHeader.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import PageHeader from './PageHeader';

test('renders eyebrow and title', () => {
  render(<PageHeader eyebrow="Daily journal" title="Log" accent="#22C55E" />);
  expect(screen.getByText('Daily journal')).toBeInTheDocument();
  expect(screen.getByText('Log')).toBeInTheDocument();
});
```

- [ ] **Step 9: Write `frontend/src/components/PageHeader.jsx`**

```jsx
export default function PageHeader({ eyebrow, title, right, accent }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: 32, borderBottom: '1px solid #1a1a18', marginBottom: 32, gap: 32 }}>
      <div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>{eyebrow}</div>
        <div style={{ fontFamily: "'Inter Tight', system-ui, sans-serif", fontSize: 64, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', lineHeight: 0.9 }}>{title}</div>
      </div>
      {right && <div>{right}</div>}
    </div>
  );
}
```

- [ ] **Step 10: Run all 4 tests to verify they pass**

Run: `cd frontend && npm test -- Sidebar MobileTabBar MobileTopBar PageHeader`

Expected: PASS all 4

- [ ] **Step 11: Commit**

```bash
git add frontend/src/components/Sidebar.jsx frontend/src/components/Sidebar.test.jsx
git add frontend/src/components/MobileTabBar.jsx frontend/src/components/MobileTabBar.test.jsx
git add frontend/src/components/MobileTopBar.jsx frontend/src/components/MobileTopBar.test.jsx
git add frontend/src/components/PageHeader.jsx frontend/src/components/PageHeader.test.jsx
git commit -m "feat(frontend): add Sidebar, MobileTopBar, MobileTabBar, PageHeader"
```

---

### Task 7: BinaryTask + WaterTask + PhotoTask

**Files:** One file + test per component — 3 components in this task.

- [ ] **Step 1: Write the failing test `frontend/src/components/BinaryTask.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BinaryTask from './BinaryTask';

const task = { id: 'w1', label: 'Workout 1', sub: '45 min' };

test('renders task label and sub', () => {
  render(<BinaryTask task={task} checked={false} onToggle={() => {}} accent="#22C55E" />);
  expect(screen.getByText('Workout 1')).toBeInTheDocument();
  expect(screen.getByText('45 MIN')).toBeInTheDocument();
});

test('calls onToggle on click', async () => {
  const onToggle = vi.fn();
  render(<BinaryTask task={task} checked={false} onToggle={onToggle} accent="#22C55E" />);
  await userEvent.click(screen.getByRole('button'));
  expect(onToggle).toHaveBeenCalledTimes(1);
});

test('checked: label has line-through', () => {
  const { container } = render(<BinaryTask task={task} checked={true} onToggle={() => {}} accent="#22C55E" />);
  const label = container.querySelector('[style*="line-through"]');
  expect(label).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- BinaryTask`

Expected: FAIL — "Cannot find module './BinaryTask'"

- [ ] **Step 3: Write `frontend/src/components/BinaryTask.jsx`**

```jsx
import CheckGlyph from './CheckGlyph';

export default function BinaryTask({ task, checked, onToggle, accent }) {
  return (
    <button onClick={onToggle} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 16, padding: '18px 20px', background: 'transparent', border: 'none', borderBottom: '1px solid #1a1a18', cursor: 'pointer', textAlign: 'left', color: 'inherit', fontFamily: 'inherit' }}
      onMouseEnter={e => e.currentTarget.style.background = '#0f0f0e'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      <CheckGlyph checked={checked} accent={accent} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', color: checked ? '#6b6b66' : '#f4f1ea', textDecoration: checked ? 'line-through' : 'none', textDecorationColor: '#3a3a37' }}>{task.label}</div>
        <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{task.sub}</div>
      </div>
    </button>
  );
}
```

- [ ] **Step 4: Write the failing test `frontend/src/components/WaterTask.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WaterTask from './WaterTask';

const task = { id: 'water', label: 'Water', sub: '1 gallon', target: 16 };

test('renders value/target counter', () => {
  render(<WaterTask task={task} value={11} onInc={() => {}} onDec={() => {}} accent="#22C55E" />);
  expect(screen.getByText('11/16')).toBeInTheDocument();
});

test('calls onInc when + clicked', async () => {
  const onInc = vi.fn();
  render(<WaterTask task={task} value={11} onInc={onInc} onDec={() => {}} accent="#22C55E" />);
  await userEvent.click(screen.getByText('+'));
  expect(onInc).toHaveBeenCalledTimes(1);
});

test('calls onDec when − clicked', async () => {
  const onDec = vi.fn();
  render(<WaterTask task={task} value={11} onInc={() => {}} onDec={onDec} accent="#22C55E" />);
  await userEvent.click(screen.getByText('−'));
  expect(onDec).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 5: Write `frontend/src/components/WaterTask.jsx`**

```jsx
import CheckGlyph from './CheckGlyph';
import WaterDots from './WaterDots';

export default function WaterTask({ task, value, onInc, onDec, accent, compact = false }) {
  const done = value >= task.target;
  return (
    <div style={{ padding: '18px 20px', borderBottom: '1px solid #1a1a18' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
        <CheckGlyph checked={done} accent={accent} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', color: done ? '#6b6b66' : '#f4f1ea' }}>{task.label}</div>
          <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{task.sub}</div>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, color: '#a8a59b', fontVariantNumeric: 'tabular-nums' }}>{value}/{task.target}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 44 }}>
        <button onClick={onDec} disabled={value === 0} style={{ width: 32, height: 32, borderRadius: 6, border: '1px solid #2a2a28', background: '#0f0f0e', color: value === 0 ? '#3a3a37' : '#f4f1ea', fontSize: 18, cursor: value === 0 ? 'default' : 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
        <WaterDots value={value} target={task.target} accent={accent} compact={compact} />
        <button onClick={onInc} disabled={value >= 32} style={{ width: 32, height: 32, borderRadius: 6, border: '1px solid #2a2a28', background: '#0f0f0e', color: value >= 32 ? '#3a3a37' : '#f4f1ea', fontSize: 18, cursor: value >= 32 ? 'default' : 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Write the failing test `frontend/src/components/PhotoTask.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import PhotoTask from './PhotoTask';

const task = { id: 'photo', label: 'Progress photo', sub: 'daily' };

test('renders ADD button when no photo', () => {
  render(<PhotoTask task={task} photo={false} onUpload={() => {}} accent="#22C55E" />);
  expect(screen.getByText('ADD')).toBeInTheDocument();
});

test('renders SAVED when photo exists', () => {
  render(<PhotoTask task={task} photo={true} onUpload={() => {}} accent="#22C55E" />);
  expect(screen.getByText(/SAVED/)).toBeInTheDocument();
});
```

- [ ] **Step 7: Write `frontend/src/components/PhotoTask.jsx`**

```jsx
import { useRef } from 'react';
import CheckGlyph from './CheckGlyph';

export default function PhotoTask({ task, photo, onUpload, accent }) {
  const inputRef = useRef(null);
  return (
    <div style={{ padding: '18px 20px', borderBottom: '1px solid #1a1a18', display: 'flex', alignItems: 'center', gap: 16 }}>
      <CheckGlyph checked={!!photo} accent={accent} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', color: photo ? '#6b6b66' : '#f4f1ea' }}>{task.label}</div>
        <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{task.sub}</div>
      </div>
      <button onClick={() => inputRef.current?.click()} style={{ width: 56, height: 56, borderRadius: 6, border: photo ? 'none' : '1px dashed #3a3a37', background: photo ? `linear-gradient(135deg, ${accent}22, ${accent}44)` : '#0f0f0e', color: '#6b6b66', cursor: 'pointer', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.06em', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
        {photo ? (
          <>
            <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(45deg, transparent 0 6px, rgba(255,255,255,0.04) 6px 7px)' }} />
            <span style={{ color: accent, fontWeight: 600, position: 'relative' }}>✓ SAVED</span>
          </>
        ) : 'ADD'}
        <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onUpload} />
      </button>
    </div>
  );
}
```

- [ ] **Step 8: Run all 3 tests to verify they pass**

Run: `cd frontend && npm test -- BinaryTask WaterTask PhotoTask`

Expected: PASS all 3

- [ ] **Step 9: Commit**

```bash
git add frontend/src/components/BinaryTask.jsx frontend/src/components/BinaryTask.test.jsx
git add frontend/src/components/WaterTask.jsx frontend/src/components/WaterTask.test.jsx
git add frontend/src/components/PhotoTask.jsx frontend/src/components/PhotoTask.test.jsx
git commit -m "feat(frontend): add BinaryTask, WaterTask, PhotoTask"
```

---

### Task 8: StreakGrid + CovenantBanner + BonusBlock + NotesBlock

**Files:** One file + test per component — 4 components in this task.

- [ ] **Step 1: Write the failing test `frontend/src/components/StreakGrid.test.jsx`**

```jsx
import { render } from '@testing-library/react';
import StreakGrid from './StreakGrid';

test('renders 75 cells', () => {
  const { container } = render(<StreakGrid days={[]} currentDay={1} accent="#22C55E" />);
  const grid = container.querySelector('[style*="grid-template-columns"]');
  expect(grid.children.length).toBe(75);
});

test('isMobile uses 15 columns', () => {
  const { container } = render(<StreakGrid days={[]} currentDay={1} accent="#22C55E" isMobile={true} />);
  const grid = container.querySelector('[style*="repeat(15"]');
  expect(grid).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npm test -- StreakGrid`

Expected: FAIL — "Cannot find module './StreakGrid'"

- [ ] **Step 3: Write `frontend/src/components/StreakGrid.jsx`**

```jsx
export default function StreakGrid({ days = [], currentDay, isMobile = false, accent }) {
  const cols = isMobile ? 15 : 25;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, alignItems: 'baseline' }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase' }}>The grid</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.1em', display: 'flex', gap: 14 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 8, height: 8, background: accent, display: 'inline-block' }} />DONE</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 8, height: 8, background: '#3a1410', display: 'inline-block' }} />MISS</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 4 }}>
        {Array.from({ length: 75 }).map((_, i) => {
          const dayNum = i + 1;
          const entry = days.find(d => d.day_number === dayNum);
          const isToday = dayNum === currentDay;
          const isFuture = dayNum > currentDay;
          let bg = '#141413', border = '1px solid #1a1a18';
          if (entry?.completed) { bg = accent; border = 'none'; }
          else if (entry?.is_missed) { bg = '#3a1410'; border = 'none'; }
          else if (isToday) { bg = 'transparent'; border = `1.5px solid ${accent}`; }
          return (
            <div key={dayNum} style={{ aspectRatio: '1', background: bg, border, position: 'relative' }}>
              {isToday && <div style={{ position: 'absolute', inset: 2, background: accent, opacity: 0.25, animation: 'pulse75 1.6s ease-in-out infinite' }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Write the failing test `frontend/src/components/CovenantBanner.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import CovenantBanner from './CovenantBanner';

test('shows reset message when not done', () => {
  render(<CovenantBanner allDone={false} accent="#22C55E" />);
  expect(screen.getByText(/miss one task/i)).toBeInTheDocument();
});

test('shows complete message when all done', () => {
  render(<CovenantBanner allDone={true} accent="#22C55E" />);
  expect(screen.getByText(/day complete/i)).toBeInTheDocument();
});
```

- [ ] **Step 5: Write `frontend/src/components/CovenantBanner.jsx`**

```jsx
export default function CovenantBanner({ accent, allDone }) {
  return (
    <div style={{ padding: '14px 20px', borderTop: '1px solid #1a1a18', borderBottom: '1px solid #1a1a18', background: allDone ? `${accent}15` : '#0d0d0c', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: allDone ? accent : '#3a3a37', boxShadow: allDone ? `0 0 12px ${accent}` : 'none' }} />
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.1em', color: allDone ? accent : '#a8a59b', textTransform: 'uppercase' }}>
        {allDone ? 'Day complete · streak protected' : 'Miss one task, start over at day 01'}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Write the failing test `frontend/src/components/BonusBlock.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BonusBlock from './BonusBlock';

const items = [{ id: 'b1', label: 'Cold shower', done: false }];

test('renders bonus items', () => {
  render(<BonusBlock items={items} draft="" setDraft={() => {}} onToggle={() => {}} onAdd={() => {}} onRemove={() => {}} accent="#22C55E" doneCount={0} />);
  expect(screen.getByText('Cold shower')).toBeInTheDocument();
});

test('calls onToggle when item clicked', async () => {
  const onToggle = vi.fn();
  render(<BonusBlock items={items} draft="" setDraft={() => {}} onToggle={onToggle} onAdd={() => {}} onRemove={() => {}} accent="#22C55E" doneCount={0} />);
  await userEvent.click(screen.getAllByRole('button')[0]);
  expect(onToggle).toHaveBeenCalledWith('b1');
});

test('shows ADD button when draft not empty', () => {
  render(<BonusBlock items={[]} draft="meditation" setDraft={() => {}} onToggle={() => {}} onAdd={() => {}} onRemove={() => {}} accent="#22C55E" doneCount={0} />);
  expect(screen.getByText('ADD')).toBeInTheDocument();
});
```

- [ ] **Step 7: Write `frontend/src/components/BonusBlock.jsx`**

```jsx
export default function BonusBlock({ items, draft, setDraft, onToggle, onAdd, onRemove, accent, doneCount }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 10 }}>
          Bonus
          <span style={{ fontSize: 9, padding: '2px 6px', border: '1px solid #2a2a28', color: '#6b6b66', letterSpacing: '0.12em' }}>OPTIONAL</span>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#a8a59b', letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' }}>{doneCount}/{items.length}</div>
      </div>
      <div style={{ border: '1px dashed #2a2a28' }}>
        {items.length === 0 && <div style={{ padding: '18px 20px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em' }}>No bonus habits yet. Add one below.</div>}
        {items.map((b, i) => (
          <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', borderBottom: i < items.length - 1 ? '1px dashed #1f1f1d' : 'none' }}>
            <button onClick={() => onToggle(b.id)} style={{ width: 22, height: 22, borderRadius: '50%', border: b.done ? `1.5px solid ${accent}` : '1.5px dashed #3a3a37', background: b.done ? accent : 'transparent', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {b.done && <svg width="10" height="8" viewBox="0 0 14 10" fill="none"><path d="M1 5L5 9L13 1" stroke="#0a0a09" strokeWidth="2.5" strokeLinecap="square" /></svg>}
            </button>
            <div style={{ flex: 1, fontSize: 15, color: b.done ? '#6b6b66' : '#f4f1ea', textDecoration: b.done ? 'line-through' : 'none', textDecorationColor: '#3a3a37' }}>{b.label}</div>
            <button onClick={() => onRemove(b.id)} style={{ background: 'transparent', border: 'none', color: '#3a3a37', cursor: 'pointer', fontFamily: "'JetBrains Mono', monospace", fontSize: 14, padding: 4, lineHeight: 1 }}
              onMouseEnter={e => e.currentTarget.style.color = '#a8a59b'}
              onMouseLeave={e => e.currentTarget.style.color = '#3a3a37'}>×</button>
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', borderTop: items.length > 0 ? '1px dashed #1f1f1d' : 'none' }}>
          <div style={{ padding: '0 0 0 22px', color: '#3a3a37', fontFamily: "'JetBrains Mono', monospace", fontSize: 14 }}>+</div>
          <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && onAdd()}
            placeholder="Add a bonus habit…" style={{ flex: 1, padding: '14px 12px', background: 'transparent', border: 'none', outline: 'none', color: '#f4f1ea', fontSize: 14, fontFamily: "'Inter Tight', system-ui, sans-serif" }} />
          {draft.trim() && <button onClick={onAdd} style={{ margin: '0 12px', padding: '6px 12px', background: accent, color: '#0a0a09', border: 'none', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.1em', cursor: 'pointer', fontWeight: 700 }}>ADD</button>}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Write the failing test `frontend/src/components/NotesBlock.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotesBlock from './NotesBlock';

test('renders char count', () => {
  render(<NotesBlock value="hello" onChange={() => {}} accent="#22C55E" />);
  expect(screen.getByText('5 CHARS')).toBeInTheDocument();
});

test('calls onChange when typing', async () => {
  const onChange = vi.fn();
  render(<NotesBlock value="" onChange={onChange} accent="#22C55E" />);
  await userEvent.type(screen.getByRole('textbox'), 'abc');
  expect(onChange).toHaveBeenCalled();
});
```

- [ ] **Step 9: Write `frontend/src/components/NotesBlock.jsx`**

```jsx
export default function NotesBlock({ value, onChange, accent }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase' }}>Notes</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' }}>{value.length} CHARS</div>
      </div>
      <div style={{ border: '1px solid #1a1a18', background: '#0d0d0c', position: 'relative' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(transparent 0 27px, #141413 27px 28px)', pointerEvents: 'none', marginTop: 14 }} />
        <textarea value={value} onChange={e => onChange(e.target.value)}
          placeholder="What went well? What hurt? Book progress, observations…"
          rows={6} style={{ width: '100%', padding: '14px 18px', background: 'transparent', border: 'none', outline: 'none', color: '#f4f1ea', fontSize: 14, lineHeight: '28px', fontFamily: "'JetBrains Mono', monospace", resize: 'vertical', minHeight: 140, position: 'relative' }} />
      </div>
    </div>
  );
}
```

- [ ] **Step 10: Run all 4 tests to verify they pass**

Run: `cd frontend && npm test -- StreakGrid CovenantBanner BonusBlock NotesBlock`

Expected: PASS all 4

- [ ] **Step 11: Commit**

```bash
git add frontend/src/components/StreakGrid.jsx frontend/src/components/StreakGrid.test.jsx
git add frontend/src/components/CovenantBanner.jsx frontend/src/components/CovenantBanner.test.jsx
git add frontend/src/components/BonusBlock.jsx frontend/src/components/BonusBlock.test.jsx
git add frontend/src/components/NotesBlock.jsx frontend/src/components/NotesBlock.test.jsx
git commit -m "feat(frontend): add StreakGrid, CovenantBanner, BonusBlock, NotesBlock"
```
