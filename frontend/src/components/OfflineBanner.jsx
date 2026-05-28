import { useOnline } from '../hooks/useOnline';

export default function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9999,
      background: '#0d0d0c',
      borderBottom: '1px solid #1a1a18',
      padding: '10px 20px',
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 11,
      letterSpacing: '0.14em',
      color: '#6b6b66',
      textAlign: 'center',
      textTransform: 'uppercase',
    }}>
      You're offline · showing cached data
    </div>
  );
}
