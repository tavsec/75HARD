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
