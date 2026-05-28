export default function Pill({ children, accent, tone = 'muted' }) {
  const styles = {
    muted:  { color: '#a8a59b', borderColor: '#2a2a28', background: 'transparent' },
    accent: { color: accent,    borderColor: accent,    background: `${accent}15` },
    danger: { color: '#d97757', borderColor: '#3a1410', background: '#1a0a08' },
  }[tone];
  return (
    <span style={{
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 10, letterSpacing: '0.12em',
      padding: '4px 8px',
      border: `1px solid ${styles.borderColor}`,
      color: styles.color,
      background: styles.background,
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
      display: 'inline-block',
    }}>{children}</span>
  );
}
