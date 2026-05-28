import useStats from '../hooks/useStats';
import { useResponsive } from '../hooks/useResponsive';
import Sidebar from '../components/Sidebar';
import MobileTopBar from '../components/MobileTopBar';
import MobileTabBar from '../components/MobileTabBar';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../hooks/useAuth';

const ACCENT = '#22C55E';
function getAccent(user) { return user?.accent || ACCENT; }

function KPI({ label, value, unit, delta, accent }) {
  return (
    <div style={{ padding: '20px 22px', border: '1px solid #1a1a18', background: '#0d0d0c' }}>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 10 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{value}</div>
        {unit && <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{unit}</div>}
      </div>
      {delta && <div style={{ marginTop: 8, fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#a8a59b', letterSpacing: '0.06em' }}>{delta}</div>}
    </div>
  );
}

function Card({ title, subtitle, children, span = 1 }) {
  return (
    <div style={{ padding: 28, border: '1px solid #1a1a18', background: '#0d0d0c', gridColumn: `span ${span}` }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 6 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 13, color: '#a8a59b' }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

function WaterTrendChart({ data, accent }) {
  if (!data?.length) return null;
  const W = 540, H = 180, padL = 32, padR = 8, padT = 12, padB = 24;
  const max = 20;
  const span = data.length > 1 ? data.length - 1 : 1;
  const x = i => padL + (i / span) * (W - padL - padR);
  const y = v => padT + (1 - v / max) * (H - padT - padB);
  const points = data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const areaPoints = `${padL},${H - padB} ${points} ${x(data.length - 1)},${H - padB}`;
  const gridVals = [0, 4, 8, 12, 16];
  const xLabelIndices = [...new Set([0, Math.floor(data.length / 4), Math.floor(data.length / 2), Math.floor(3 * data.length / 4), data.length - 1])];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {gridVals.map(v => (
        <g key={v}>
          <line x1={padL} y1={y(v)} x2={W - padR} y2={y(v)} stroke="#1a1a18" strokeWidth="1" strokeDasharray={v === 16 ? 'none' : '2 3'} />
          <text x={padL - 6} y={y(v) + 3} textAnchor="end" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">{v}</text>
        </g>
      ))}
      <line x1={padL} y1={y(16)} x2={W - padR} y2={y(16)} stroke={accent} strokeWidth="1" strokeDasharray="4 3" opacity="0.4" />
      <polygon points={areaPoints} fill={accent} opacity="0.12" />
      <polyline points={points} fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
      {data.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="2" fill="#0a0a09" stroke={accent} strokeWidth="1.5" />)}
      {xLabelIndices.map(i => (
        <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">D{String(i + 1).padStart(2, '0')}</text>
      ))}
    </svg>
  );
}

function ReadingChart({ data, accent }) {
  if (!data?.length) return null;
  const W = 540, H = 180, padL = 32, padR = 8, padT = 12, padB = 24;
  const max = Math.max(30, ...data);
  const bw = (W - padL - padR) / data.length * 0.7;
  const yPos = v => padT + (1 - v / max) * (H - padT - padB);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {[0, 10, 20, 30].map(v => (
        <g key={v}>
          <line x1={padL} y1={yPos(v)} x2={W - padR} y2={yPos(v)} stroke="#1a1a18" strokeDasharray={v === 0 ? 'none' : '2 3'} />
          <text x={padL - 6} y={yPos(v) + 3} textAnchor="end" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">{v}</text>
        </g>
      ))}
      <line x1={padL} y1={yPos(10)} x2={W - padR} y2={yPos(10)} stroke={accent} strokeDasharray="4 3" opacity="0.5" />
      {data.map((v, i) => {
        const h = (v / max) * (H - padT - padB);
        const xPos = padL + i * ((W - padL - padR) / data.length) + ((W - padL - padR) / data.length - bw) / 2;
        return <rect key={i} x={xPos} y={H - padB - h} width={bw} height={h} fill={v >= 10 ? accent : '#3a3a37'} />;
      })}
      {[...new Set([0, Math.floor(data.length / 4), Math.floor(data.length / 2), Math.floor(3 * data.length / 4), data.length - 1])].map(i => (
        <text key={i} x={padL + i * ((W - padL - padR) / data.length) + (W - padL - padR) / data.length / 2} y={H - 6} textAnchor="middle" fill="#6b6b66" fontSize="9" fontFamily="'JetBrains Mono', monospace">D{String(i + 1).padStart(2, '0')}</text>
      ))}
    </svg>
  );
}

function CompletionBars({ taskAdherence, accent }) {
  const items = [
    ['Workout 1', taskAdherence?.workout1 ?? 0],
    ['Workout 2', taskAdherence?.workout2 ?? 0],
    ['Diet', taskAdherence?.diet ?? 0],
    ['Water · 1 gallon', taskAdherence?.water ?? 0],
    ['Reading · 10 pages', taskAdherence?.reading ?? 0],
    ['Progress photo', taskAdherence?.photo ?? 0],
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {items.map(([label, rate]) => {
        const pct = Math.round(rate * 100);
        return (
          <div key={label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'baseline' }}>
              <div style={{ fontSize: 13, color: '#f4f1ea' }}>{label}</div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: pct === 100 ? accent : '#a8a59b', letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' }}>{pct}%</div>
            </div>
            <div style={{ height: 4, background: '#141413', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: accent }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DowHeatmap({ dowPattern, accent }) {
  const categories = [
    ['WORKOUTS', dowPattern?.workouts || [1, 1, 1, 1, 1, 0.95, 0.9]],
    ['DIET',     dowPattern?.diet    || [0.95, 1, 0.92, 1, 0.85, 0.9, 0.95]],
    ['WATER',    dowPattern?.water   || [0.9, 0.95, 1, 0.92, 0.78, 0.8, 0.88]],
    ['READING',  dowPattern?.reading || [1, 1, 1, 1, 0.95, 0.85, 0.92]],
  ];
  const dow = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '80px repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
        <div />
        {dow.map((d, i) => <div key={i} style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.1em', textAlign: 'center' }}>{d}</div>)}
      </div>
      {categories.map(([label, row]) => (
        <div key={label} style={{ display: 'grid', gridTemplateColumns: '80px repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#a8a59b', letterSpacing: '0.1em', display: 'flex', alignItems: 'center' }}>{label}</div>
          {row.map((v, j) => (
            <div key={j} style={{ aspectRatio: '1.5', background: accent, opacity: 0.1 + v * 0.9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: v > 0.85 ? '#0a0a09' : '#f4f1ea' }}>
              {Math.round(v * 100)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function StatsScreen() {
  const auth = useAuth();
  const user = auth?.user;
  const accent = getAccent(user);
  const { isMobile } = useResponsive();
  const { stats, loading, error } = useStats();

  if (loading) {
    return (
      <div style={{ background: '#0a0a09', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', fontSize: 12 }}>LOADING…</div>
    );
  }

  if (error || !stats) {
    return (
      <div style={{ background: '#0a0a09', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", color: '#6b6b66', fontSize: 12 }}>Failed to load stats.</div>
    );
  }

  const kpis = [
    { label: 'Adherence', value: stats.adherence_pct ?? '—', unit: '%' },
    { label: 'Current streak', value: stats.current_streak ?? '—', unit: 'days' },
    { label: 'Pages read', value: stats.pages_read ?? '—', unit: 'pages' },
    { label: 'Gallons water', value: stats.gallons_water != null ? stats.gallons_water.toFixed(1) : '—', unit: 'gal' },
    { label: 'Workouts', value: stats.workout_sessions ?? '—', unit: 'sessions' },
  ];

  const records = stats.records || {};

  if (isMobile) {
    return (
      <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", paddingBottom: 80, position: 'relative' }}>
        <MobileTopBar accent={accent} />
        <div style={{ padding: '24px 24px 0', borderBottom: '1px solid #1a1a18', marginBottom: 16 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', marginBottom: 4, textTransform: 'uppercase' }}>Performance</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 0.9, marginBottom: 20 }}>Stats</div>
        </div>
        <div style={{ padding: '0 24px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {kpis.slice(0, 4).map(k => <KPI key={k.label} {...k} accent={accent} />)}
          <div style={{ gridColumn: '1 / -1' }}><KPI {...kpis[4]} accent={accent} /></div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 4 }}>Water · trend</div>
            <div style={{ fontSize: 12, color: '#a8a59b', marginBottom: 16 }}>vs 16-cup target</div>
            <WaterTrendChart data={stats.water_by_day} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 4 }}>Reading · pages/day</div>
            <div style={{ fontSize: 12, color: '#a8a59b', marginBottom: 16 }}>Dim bars are sub-10 misses</div>
            <ReadingChart data={stats.pages_by_day} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 16 }}>Task adherence</div>
            <CompletionBars taskAdherence={stats.task_adherence} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 16 }}>Day-of-week pattern</div>
            <DowHeatmap dowPattern={stats.dow_pattern} accent={accent} />
          </div>
        </div>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ padding: 20, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 16 }}>Personal records</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {[
                ['Most pages', records.most_pages, `Day ${records.most_pages_day}`],
                ['Most water', records.most_water ? `${records.most_water}c` : '—', records.most_water_day ? `Day ${records.most_water_day}` : ''],
                ['Earliest photo', records.earliest_photo || '—', records.earliest_photo_day ? `Day ${records.earliest_photo_day}` : ''],
              ].map(([label, value, sub]) => (
                <div key={label}>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: '#6b6b66', letterSpacing: '0.14em', marginBottom: 6, textTransform: 'uppercase' }}>{label}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.04em', color: accent, lineHeight: 1, fontVariantNumeric: 'tabular-nums', marginBottom: 4 }}>{value ?? '—'}</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#a8a59b', letterSpacing: '0.06em' }}>{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <MobileTabBar active="stats" accent={accent} />
      </div>
    );
  }

  return (
    <div style={{ background: '#0a0a09', color: '#f4f1ea', minHeight: '100%', fontFamily: "'Inter Tight', system-ui, sans-serif", display: 'flex' }}>
      <Sidebar active="stats" accent={accent} />
      <div style={{ flex: 1, padding: '40px 56px', minWidth: 0 }}>
        <PageHeader eyebrow="Performance" title="Stats" accent={accent} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 32 }}>
          {kpis.map(k => <KPI key={k.label} {...k} accent={accent} />)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <Card title="Water · trend" subtitle="Cups per day vs 16-cup target">
            <WaterTrendChart data={stats.water_by_day} accent={accent} />
          </Card>
          <Card title="Reading · pages per day" subtitle="Bars below 10 pages are misses">
            <ReadingChart data={stats.pages_by_day} accent={accent} />
          </Card>
          <Card title="Task adherence" subtitle="Hit rate by category for this attempt">
            <CompletionBars taskAdherence={stats.task_adherence} accent={accent} />
          </Card>
          <Card title="Day-of-week pattern" subtitle="Heat = adherence rate, Mon → Sun">
            <DowHeatmap dowPattern={stats.dow_pattern} accent={accent} />
          </Card>
        </div>
        <div style={{ marginTop: 32, padding: 28, border: '1px solid #1a1a18', background: '#0d0d0c' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 24 }}>Personal records</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 32 }}>
            {[
              ['Most pages in a day', records.most_pages ?? '—', records.most_pages_day ? `Day ${records.most_pages_day}` : ''],
              ['Most water', records.most_water ? `${records.most_water} cups` : '—', records.most_water_day ? `Day ${records.most_water_day}` : ''],
              ['Earliest photo', records.earliest_photo || '—', records.earliest_photo_day ? `Day ${records.earliest_photo_day}` : ''],
              ['Total resets', stats.total_resets ?? 0, 'lifetime'],
            ].map(([label, value, sub]) => (
              <div key={label}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#6b6b66', letterSpacing: '0.14em', marginBottom: 10, textTransform: 'uppercase' }}>{label}</div>
                <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.04em', color: accent, lineHeight: 1, fontVariantNumeric: 'tabular-nums', marginBottom: 8 }}>{value}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#a8a59b', letterSpacing: '0.06em' }}>{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
