import React from 'react';
import type { TerrainLabel } from '../types';
import { healthColor } from '../data/mockData';

interface ClusterLabelsProps {
  labels: TerrainLabel[];
  zoom: number;
  highlightedIds?: number[];
}

export const ClusterLabels = React.memo(function ClusterLabels({ labels, zoom, highlightedIds = [] }: ClusterLabelsProps) {
  if (!labels || !labels.length || zoom > 1.4) return null;
  const opacity = zoom > 1.15 ? Math.max(0, 1 - (zoom - 1.15) / 0.25) : 1;
  // Collision avoidance: push overlapping labels upward
  const sorted = [...labels].sort((a, b) => a.sy - b.sy);
  const placed: Array<TerrainLabel & { y: number }> = [];
  for (const l of sorted) {
    let y = l.sy;
    for (const p of placed) {
      if (Math.abs(l.sx - p.sx) < 90 && y > p.y - 20 && y < p.y + 20) {
        y = p.y - 22;
      }
    }
    placed.push({ ...l, y });
  }
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 4 }}>
      {placed.map(l => {
        const connH = (l.peakSy || l.sy) - l.y;
        return (
          <React.Fragment key={l.id}>
            {connH > 6 && <div style={{
              position: 'absolute', left: l.sx, top: l.y + 2,
              width: 1, height: connH - 2,
              background: 'rgba(120,100,160,0.18)',
              pointerEvents: 'none',
            }} />}
            {connH > 6 && <div style={{
              position: 'absolute', left: l.sx - 1.5, top: l.y + connH - 1,
              width: 3, height: 3, borderRadius: '50%',
              background: 'rgba(120,100,160,0.25)',
            }} />}
            <div className="glass" style={{
              position: 'absolute', left: l.sx, top: l.y,
              transform: 'translate(-50%, -100%) translateY(-3px)',
              padding: '2px 8px', fontSize: 9, fontWeight: 500, color: '#555',
              opacity, borderRadius: 6, whiteSpace: 'nowrap',
              background: highlightedIds.includes(l.id) ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.80)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.3)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              lineHeight: '16px',
              animation: highlightedIds.includes(l.id) ? 'highlight-pulse 2s ease-in-out infinite' : 'none',
            }}>
              <span style={{
                display: 'inline-block', width: 4, height: 4, borderRadius: '50%',
                background: healthColor(l.health), marginRight: 4, verticalAlign: 'middle',
              }} />
              {l.name}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
});
