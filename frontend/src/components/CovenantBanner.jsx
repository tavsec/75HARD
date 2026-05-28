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
