export default function PageHeader({ eyebrow, title, right, accent }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: 32, borderBottom: '1px solid #1a1a18', marginBottom: 32, gap: 32 }}>
      <div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>{eyebrow}</div>
        <div style={{ fontFamily: "'Inter Tight', system-ui, sans-serif", fontSize: 64, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', lineHeight: 0.9 }}>{title}</div>
      </div>
      {right && <div>{right}</div>}
    </div>
  );
}
