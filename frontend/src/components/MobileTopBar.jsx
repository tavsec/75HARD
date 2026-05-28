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
