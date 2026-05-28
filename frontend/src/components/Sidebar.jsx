import { useNavigate } from 'react-router-dom';

const NAV_ITEMS = [
  { key: 'today', label: 'Today' },
  { key: 'grid', label: 'The Grid' },
  { key: 'log', label: 'Log' },
  { key: 'photos', label: 'Photos' },
  { key: 'stats', label: 'Stats' },
];

export default function Sidebar({ active, accent }) {
  const navigate = useNavigate();
  return (
    <div style={{ width: 220, borderRight: '1px solid #1a1a18', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 32, flexShrink: 0, alignSelf: 'stretch' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 28, height: 28, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, fontWeight: 700, color: '#0a0a09' }}>75</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, letterSpacing: '0.16em' }}>HARD</div>
      </div>
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map(({ key, label }) => {
          const isActive = key === active;
          return (
            <div key={key} onClick={() => navigate(`/${key}`)} style={{ padding: '10px 14px', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: isActive ? '#f4f1ea' : '#6b6b66', background: isActive ? '#141413' : 'transparent', borderLeft: isActive ? `2px solid ${accent}` : '2px solid transparent', cursor: 'pointer' }}>
              {label.toUpperCase()}
            </div>
          );
        })}
      </nav>
      <div style={{ marginTop: 'auto' }}>
        <div style={{ padding: 16, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 8 }}>THE RULES</div>
          <div style={{ fontSize: 11, color: '#a8a59b', lineHeight: 1.5 }}>Miss one task. Start over. No exceptions.</div>
        </div>
      </div>
    </div>
  );
}
