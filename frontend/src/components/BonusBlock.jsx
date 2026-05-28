export default function BonusBlock({ items, draft, setDraft, onToggle, onAdd, onRemove, accent, doneCount }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 10 }}>
          Bonus
          <span style={{ fontSize: 9, padding: '2px 6px', border: '1px solid #2a2a28', color: '#6b6b66', letterSpacing: '0.12em' }}>OPTIONAL</span>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#a8a59b', letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' }}>{doneCount}/{items.length}</div>
      </div>
      <div style={{ border: '1px dashed #2a2a28' }}>
        {items.length === 0 && <div style={{ padding: '18px 20px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em' }}>No bonus habits yet. Add one below.</div>}
        {items.map((b, i) => (
          <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', borderBottom: i < items.length - 1 ? '1px dashed #1f1f1d' : 'none' }}>
            <button onClick={() => onToggle(b.id)} style={{ width: 22, height: 22, borderRadius: '50%', border: b.done ? `1.5px solid ${accent}` : '1.5px dashed #3a3a37', background: b.done ? accent : 'transparent', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {b.done && <svg width="10" height="8" viewBox="0 0 14 10" fill="none"><path d="M1 5L5 9L13 1" stroke="#0a0a09" strokeWidth="2.5" strokeLinecap="square" /></svg>}
            </button>
            <div style={{ flex: 1, fontSize: 15, color: b.done ? '#6b6b66' : '#f4f1ea', textDecoration: b.done ? 'line-through' : 'none', textDecorationColor: '#3a3a37' }}>{b.label}</div>
            <button onClick={() => onRemove(b.id)} style={{ background: 'transparent', border: 'none', color: '#3a3a37', cursor: 'pointer', fontFamily: "'JetBrains Mono', monospace", fontSize: 14, padding: 4, lineHeight: 1 }}
              onMouseEnter={e => e.currentTarget.style.color = '#a8a59b'}
              onMouseLeave={e => e.currentTarget.style.color = '#3a3a37'}>×</button>
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', borderTop: items.length > 0 ? '1px dashed #1f1f1d' : 'none' }}>
          <div style={{ padding: '0 0 0 22px', color: '#3a3a37', fontFamily: "'JetBrains Mono', monospace", fontSize: 14 }}>+</div>
          <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && onAdd()}
            placeholder="Add a bonus habit…" style={{ flex: 1, padding: '14px 12px', background: 'transparent', border: 'none', outline: 'none', color: '#f4f1ea', fontSize: 14, fontFamily: "'Inter Tight', system-ui, sans-serif" }} />
          {draft.trim() && <button onClick={onAdd} style={{ margin: '0 12px', padding: '6px 12px', background: accent, color: '#0a0a09', border: 'none', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.1em', cursor: 'pointer', fontWeight: 700 }}>ADD</button>}
        </div>
      </div>
    </div>
  );
}
