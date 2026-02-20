import React from 'react';
import type { ClusterData } from '../types';
import { healthColor, formatCurrency } from '../data/mockData';

interface DetailPanelProps {
  data: ClusterData | null;
  onClose: () => void;
}

export const DetailPanel = React.memo(function DetailPanel({ data, onClose }: DetailPanelProps) {
  if (!data) return null;
  const stats = [
    { label: 'Team Size', value: data.team + ' people' },
    { label: 'Budget Used', value: data.budgetPct + '%' },
    { label: 'Days Remaining', value: String(data.daysLeft) },
    { label: 'Revenue', value: formatCurrency(data.revenue) },
    { label: 'Utilization', value: data.utilization + '%' },
    { label: 'Health Score', value: data.health + '/100' },
  ];
  return (
    <div className="glass panel-anim" style={{
      position: 'absolute', right: 20, top: 80, bottom: 100, width: 320, zIndex: 15,
      padding: '24px', display: 'flex', flexDirection: 'column',
      opacity: 1, transform: 'translateX(0)', overflowY: 'auto',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div className="health-dot" style={{ background: healthColor(data.health), width: 10, height: 10 }} />
            <span style={{ fontSize: 11, fontWeight: 500, color: healthColor(data.health), textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {data.health >= 75 ? 'Healthy' : data.health >= 55 ? 'Monitor' : 'At Risk'}
            </span>
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: '#2D2D2D' }}>{data.name}</h2>
        </div>
        <button onClick={onClose} style={{
          background: 'rgba(0,0,0,0.04)', border: 'none', borderRadius: 8, width: 28, height: 28,
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, color: '#999', transition: 'background 0.2s',
        }} onMouseOver={e => (e.target as HTMLElement).style.background = 'rgba(0,0,0,0.08)'}
           onMouseOut={e => (e.target as HTMLElement).style.background = 'rgba(0,0,0,0.04)'}>
          ×
        </button>
      </div>
      <div style={{ flex: 1 }}>
        {stats.map((s, i) => (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '12px 0', borderBottom: i < stats.length - 1 ? '1px solid rgba(0,0,0,0.05)' : 'none',
          }}>
            <span style={{ fontSize: 13, color: '#888' }}>{s.label}</span>
            <span style={{ fontSize: 14, fontWeight: 500, color: '#2D2D2D' }}>{s.value}</span>
          </div>
        ))}
      </div>
      <div style={{
        marginTop: 16, padding: 14, borderRadius: 12,
        background: `linear-gradient(135deg, ${healthColor(data.health)}18, ${healthColor(data.health)}08)`,
        border: `1px solid ${healthColor(data.health)}25`,
      }}>
        <div style={{ fontSize: 11, color: '#888', marginBottom: 4, fontWeight: 500 }}>OVERALL STATUS</div>
        <div style={{ fontSize: 13, color: '#555', lineHeight: 1.5 }}>
          {data.health >= 75 ? 'Project is performing well. On track for delivery with strong utilization metrics.' :
           data.health >= 55 ? 'Some metrics need attention. Review budget burn rate and team allocation.' :
           'Immediate review required. Project health is below threshold — escalate to leadership.'}
        </div>
      </div>
    </div>
  );
});
