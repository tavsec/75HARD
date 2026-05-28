import { useRegisterSW } from 'virtual:pwa-register/react';

export default function UpdateBanner() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 9999,
      background: '#0d0d0c',
      borderTop: '1px solid #1a1a18',
      padding: '10px 20px',
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 11,
      letterSpacing: '0.14em',
      color: '#6b6b66',
      textAlign: 'center',
      textTransform: 'uppercase',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 16,
    }}>
      <span>Update available</span>
      <button
        onClick={() => updateServiceWorker(true)}
        style={{
          background: 'none',
          border: '1px solid #3a3a37',
          color: '#f4f1ea',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 11,
          letterSpacing: '0.14em',
          padding: '4px 12px',
          cursor: 'pointer',
          textTransform: 'uppercase',
        }}
      >
        Reload
      </button>
    </div>
  );
}
