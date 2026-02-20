import { AnimNum } from './AnimNum';
import { PROJECTS, TIMELINE_HEALTH, healthColor } from '../data/mockData';

interface MetricsBarProps {
  timePos: number;
}

export function MetricsBar({ timePos }: MetricsBarProps) {
  const health = TIMELINE_HEALTH[0].map((_, j) => {
    const n = TIMELINE_HEALTH.length - 1;
    const seg = timePos * n;
    const i = Math.min(Math.floor(seg), n - 1);
    const f = seg - i;
    const s = f * f * (3 - 2 * f);
    return TIMELINE_HEALTH[i][j] + (TIMELINE_HEALTH[Math.min(i + 1, n)][j] - TIMELINE_HEALTH[i][j]) * s;
  });
  const avgHealth = health.reduce((a, b) => a + b, 0) / health.length;
  const totalRev = PROJECTS.reduce((a, p) => a + p.revenue, 0);
  const avgUtil = PROJECTS.reduce((a, p) => a + p.utilization, 0) / PROJECTS.length;
  const metrics = [
    { label: 'Active Revenue', value: totalRev, health: 85 },
    { label: 'Active Projects', value: PROJECTS.length, health: 90 },
    { label: 'Team Utilization', value: avgUtil, health: avgUtil >= 75 ? 85 : 60 },
    { label: 'Avg Health Score', value: avgHealth, health: avgHealth },
  ];
  return (
    <div style={{ position: 'absolute', top: 20, left: 0, right: 0, zIndex: 10, display: 'flex', justifyContent: 'center', gap: 12, padding: '0 20px', flexWrap: 'wrap', pointerEvents: 'none' }}>
      {metrics.map((m, i) => (
        <div key={i} className="glass" style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 10, pointerEvents: 'auto' }}>
          <div className="health-dot" style={{ background: healthColor(m.health) }} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 400, color: '#888', letterSpacing: '0.04em', marginBottom: 2 }}>{m.label}</div>
            <div style={{ fontSize: 18, fontWeight: 500, color: '#2D2D2D', letterSpacing: '-0.01em' }}>
              <AnimNum value={m.value} prefix={m.label.includes('Revenue') ? '$' : ''} suffix={m.label.includes('Utilization') ? '%' : ''} decimals={m.label.includes('Health') || m.label.includes('Utilization') ? 1 : 0} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
