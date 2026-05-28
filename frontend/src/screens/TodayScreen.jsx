import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useAttempt } from '../hooks/useActiveAttempt.js';
import { useDay } from '../hooks/useDay.js';
import { startNew } from '../api/attempts.js';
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
import PhotoImg from '../components/PhotoImg.jsx';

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
  const { attempt, loading: attemptLoading, setAttempt } = useAttempt();
  const { isMobile } = useResponsive();

  const dayNumber = attempt ? getDayNumber(attempt.start_date) : 1;
  const { day, load, updateDay, uploadDayPhoto, toggleBonus } = useDay(dayNumber);

  const [allDays, setAllDays] = useState([]);
  const [bonusTasks, setBonusTasks] = useState([]);
  const [bonusDraft, setBonusDraft] = useState('');
  const [notesValue, setNotesValue] = useState('');
  const notesTimer = useRef(null);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    getBonusTasks().then(setBonusTasks).catch(console.error);
  }, []);
  useEffect(() => {
    getDays().then(days => setAllDays(days || [])).catch(console.error);
  }, []);
  // Sync local notes state when the day loads or changes (e.g. navigating days)
  useEffect(() => { setNotesValue(day?.notes || ''); }, [day?.id]);

  const handleToggle = (id) => updateDay({ [id]: day?.[id] ? 0 : 1 });
  const handleWaterInc = () => updateDay({ water_cups: Math.min(32, (day?.water_cups || 0) + 1) });
  const handleWaterDec = () => updateDay({ water_cups: Math.max(0, (day?.water_cups || 0) - 1) });
  const handlePhoto = (e) => { if (e.target.files?.[0]) uploadDayPhoto(e.target.files[0]); };
  const handleNotes = useCallback((val) => {
    setNotesValue(val);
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

  if (attemptLoading) {
    return (
      <div style={{ background: '#0a0a09', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', fontSize: 12 }}>
        LOADING…
      </div>
    );
  }

  if (!attempt) {
    return (
      <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
        <div style={{ textAlign: 'center', maxWidth: 480, padding: '0 24px' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.2em', color: '#6b6b66', marginBottom: 24, textTransform: 'uppercase' }}>75 days · no exceptions</div>
          <div style={{ fontSize: 56, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 0.9, marginBottom: 32 }}>Ready to<br />start?</div>
          <div style={{ fontSize: 15, color: '#a8a59b', lineHeight: 1.6, marginBottom: 48 }}>
            Two 45-min workouts. Follow your diet. Drink a gallon of water. Read 10 pages. Take a progress photo. Every day. Miss one — start over.
          </div>
          <button
            onClick={async () => { const a = await startNew(); setAttempt(a); }}
            style={{ padding: '18px 48px', background: accent, color: '#0a0a09', border: 'none', fontFamily: "'JetBrains Mono', monospace", fontSize: 13, letterSpacing: '0.12em', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 700 }}
          >
            Start Day 01
          </button>
        </div>
      </div>
    );
  }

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
          <NotesBlock value={notesValue} onChange={handleNotes} accent={accent} />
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
          <NotesBlock value={notesValue} onChange={handleNotes} accent={accent} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          <StreakGrid days={streakDays} currentDay={dayNumber} accent={accent} />
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 14 }}>Recent photos</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
              {allDays.slice(-6).reverse().map(dd => (
                <div key={dd.day_number} style={{ aspectRatio: '3/4', background: 'linear-gradient(135deg, #141413, #1a1a18)', border: '1px solid #1a1a18', position: 'relative', overflow: 'hidden' }}>
                  {dd.photo_path
                    ? <PhotoImg path={dd.photo_path} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                    : <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(45deg, transparent 0 8px, rgba(255,255,255,0.02) 8px 9px)' }} />
                  }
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
