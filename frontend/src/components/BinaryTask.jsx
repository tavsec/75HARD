import CheckGlyph from './CheckGlyph';

export default function BinaryTask({ task, checked, onToggle, accent }) {
  return (
    <button onClick={onToggle} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 16, padding: '18px 20px', background: 'transparent', border: 'none', borderBottom: '1px solid #1a1a18', cursor: 'pointer', textAlign: 'left', color: 'inherit', fontFamily: 'inherit' }}
      onMouseEnter={e => e.currentTarget.style.background = '#0f0f0e'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      <CheckGlyph checked={checked} accent={accent} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', color: checked ? '#6b6b66' : '#f4f1ea', textDecorationLine: checked ? 'line-through' : 'none', textDecorationColor: '#3a3a37' }}>{task.label}</div>
        <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{task.sub?.toUpperCase()}</div>
      </div>
    </button>
  );
}
