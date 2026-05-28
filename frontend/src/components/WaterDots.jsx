export default function WaterDots({ value, target = 16, accent, compact = false }) {
  const cols = compact ? 8 : 16;
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gap: compact ? 4 : 6,
      flex: 1,
    }}>
      {Array.from({ length: target }).map((_, i) => {
        const filled = i < value;
        return (
          <div key={i} style={{
            height: compact ? 10 : 12,
            borderRadius: 2,
            background: filled ? accent : '#1a1a18',
            border: filled ? 'none' : '1px solid #242421',
            transition: 'background 160ms ease',
          }} />
        );
      })}
    </div>
  );
}
