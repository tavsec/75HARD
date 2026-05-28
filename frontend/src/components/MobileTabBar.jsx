import { useNavigate } from 'react-router-dom';

const TAB_ITEMS = [
  { key: 'today', label: 'TODAY' },
  { key: 'grid', label: 'GRID' },
  { key: 'log', label: 'LOG' },
  { key: 'photos', label: 'PHOTOS' },
  { key: 'stats', label: 'STATS' },
];

export default function MobileTabBar({ active, accent }) {
  const navigate = useNavigate();
  return (
    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: '#0a0a09', borderTop: '1px solid #1a1a18', padding: '12px 16px 24px', display: 'flex', justifyContent: 'space-around', fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.12em' }}>
      {TAB_ITEMS.map(({ key, label }) => {
        const isActive = key === active;
        return (
          <div key={key} onClick={() => navigate(`/${key}`)} style={{ padding: '8px 4px', color: isActive ? accent : '#6b6b66', borderTop: isActive ? `1.5px solid ${accent}` : '1.5px solid transparent', marginTop: -12, paddingTop: 12, cursor: 'pointer' }}>
            {label}
          </div>
        );
      })}
    </div>
  );
}
