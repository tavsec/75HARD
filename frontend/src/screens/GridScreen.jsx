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
      {isToday && <div aria-hidden="true" style={{ position: 'absolute', bottom: 6, right: 6, width: 5, height: 5, borderRadius: '50%', background: accent, boxShadow: `0 0 6px ${accent}` }} />}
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
