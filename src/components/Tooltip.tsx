import React from 'react';
import type { HoveredEntity } from '../types';
import { healthColor, formatCurrency } from '../data/mockData';

interface TooltipProps {
  data: HoveredEntity | null;
}

export const Tooltip = React.memo(function Tooltip({ data }: TooltipProps) {
  if (!data) return null;
  return (
    <div className="glass tooltip-anim" style={{
      position: 'fixed', left: data.sx + 16, top: data.sy - 10,
      padding: '14px 18px', zIndex: 20, pointerEvents: 'none', minWidth: 220,
      opacity: 1, transform: 'translateY(0)',
    }}>
      <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <div className="health-dot" style={{ background: healthColor(data.health) }} />
        {data.name}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px', fontSize: 12, color: '#666' }}>
        <div>Team <span style={{ color: '#2D2D2D', fontWeight: 500, float: 'right' }}>{data.team}</span></div>
        <div>Budget <span style={{ color: '#2D2D2D', fontWeight: 500, float: 'right' }}>{data.budgetPct}%</span></div>
        <div>Days left <span style={{ color: '#2D2D2D', fontWeight: 500, float: 'right' }}>{data.daysLeft}</span></div>
        <div>Health <span style={{ color: '#2D2D2D', fontWeight: 500, float: 'right' }}>{data.health}</span></div>
        <div style={{ gridColumn: 'span 2' }}>Revenue <span style={{ color: '#2D2D2D', fontWeight: 500, float: 'right' }}>{formatCurrency(data.revenue)}</span></div>
      </div>
    </div>
  );
});
