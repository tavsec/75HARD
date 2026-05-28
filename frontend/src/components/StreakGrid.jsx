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
