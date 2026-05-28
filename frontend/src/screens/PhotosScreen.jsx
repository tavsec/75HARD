import { useState, useEffect, useRef } from 'react';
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
  const auth = useAuth();
  const user = auth?.user;
  const accent = getAccent(user);
  const { isMobile } = useResponsive();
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
