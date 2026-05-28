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
