export default function CheckGlyph({ checked, accent }) {
  return (
    <div style={{
      width: 28, height: 28, borderRadius: 6,
      border: checked ? `1.5px solid ${accent}` : '1.5px solid #2a2a28',
      background: checked ? accent : 'transparent',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0, transition: 'all 140ms ease',
    }}>
      {checked && (
        <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
          <path d="M1 5L5 9L13 1" stroke="#0a0a09" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter" />
        </svg>
      )}
    </div>
  );
}
