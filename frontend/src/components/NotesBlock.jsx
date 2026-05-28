export default function NotesBlock({ value, onChange, accent }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase' }}>Notes</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' }}>{value.length} CHARS</div>
      </div>
      <div style={{ border: '1px solid #1a1a18', background: '#0d0d0c', position: 'relative' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(transparent 0 27px, #141413 27px 28px)', pointerEvents: 'none', marginTop: 14 }} />
        <textarea value={value} onChange={e => onChange(e.target.value)}
          placeholder="What went well? What hurt? Book progress, observations…"
          rows={6} style={{ width: '100%', padding: '14px 18px', background: 'transparent', border: 'none', outline: 'none', color: '#f4f1ea', fontSize: 14, lineHeight: '28px', fontFamily: "'JetBrains Mono', monospace", resize: 'vertical', minHeight: 140, position: 'relative' }} />
      </div>
    </div>
  );
}
