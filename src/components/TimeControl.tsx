import { useState } from 'react';
import { TIMELINE_LABELS } from '../data/mockData';

interface TimeControlProps {
  value: number;
  onChange: (value: number) => void;
}

export function TimeControl({ value, onChange }: TimeControlProps) {
  const [open, setOpen] = useState(false);
  const idx = Math.round(value * (TIMELINE_LABELS.length - 1));
  const label = TIMELINE_LABELS[Math.min(idx, TIMELINE_LABELS.length - 1)];
  return (
    <div className="glass" style={{
      position: 'absolute', top: 20, right: 20, zIndex: 12,
      padding: open ? '12px 18px' : '8px 14px',
      display: 'flex', alignItems: 'center', gap: open ? 12 : 8,
      transition: 'all 0.35s cubic-bezier(0.34,1.56,0.64,1)',
      width: open ? 'min(320px, calc(100% - 40px))' : 'auto',
      cursor: open ? 'default' : 'pointer',
    }} onClick={() => !open && setOpen(true)}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, cursor: 'pointer' }}
           onClick={e => { if (open) { e.stopPropagation(); setOpen(false); } }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
        </svg>
        <span style={{ fontSize: 11, color: '#999', fontWeight: 500, letterSpacing: '0.04em' }}>{label}</span>
      </div>
      {open && (
        <div style={{ flex: 1, position: 'relative' }} onClick={e => e.stopPropagation()}>
          <input type="range" min="0" max="1" step="0.005" value={value}
            onChange={e => onChange(parseFloat(e.target.value))}
            style={{ width: '100%' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, padding: '0 2px' }}>
            {TIMELINE_LABELS.map((l, i) => (
              <span key={i} style={{ fontSize: 9, color: '#BBB', fontWeight: 400 }}>{l}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
