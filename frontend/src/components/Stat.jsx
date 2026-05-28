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
