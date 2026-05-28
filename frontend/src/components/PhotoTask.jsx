import { useRef } from 'react';
import CheckGlyph from './CheckGlyph';

export default function PhotoTask({ task, photo, onUpload, accent }) {
  const inputRef = useRef(null);
  return (
    <div style={{ padding: '18px 20px', borderBottom: '1px solid #1a1a18', display: 'flex', alignItems: 'center', gap: 16 }}>
      <CheckGlyph checked={!!photo} accent={accent} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', color: photo ? '#6b6b66' : '#f4f1ea' }}>{task.label}</div>
        <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{task.sub}</div>
      </div>
      <button onClick={() => inputRef.current?.click()} style={{ width: 56, height: 56, borderRadius: 6, border: photo ? 'none' : '1px dashed #3a3a37', background: photo ? `linear-gradient(135deg, ${accent}22, ${accent}44)` : '#0f0f0e', color: '#6b6b66', cursor: 'pointer', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.06em', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
        {photo ? (
          <>
            <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(45deg, transparent 0 6px, rgba(255,255,255,0.04) 6px 7px)' }} />
            <span style={{ color: accent, fontWeight: 600, position: 'relative' }}>✓ SAVED</span>
          </>
        ) : 'ADD'}
        <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onUpload} />
      </button>
    </div>
  );
}
