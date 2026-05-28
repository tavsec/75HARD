import { useState, useEffect } from 'react';
import apiFetch from '../api/client';
import useActiveAttempt from '../hooks/useActiveAttempt';
import { useResponsive } from '../hooks/useResponsive';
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
  const auth = useAuth();
  const user = auth?.user;
  const accent = getAccent(user);
  const { isMobile } = useResponsive();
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
