import { useState, useEffect, useRef, useCallback } from 'react';
import { VoxelEngine } from './engine/VoxelEngine';
import { MetricsBar } from './components/MetricsBar';
import { ClusterLabels } from './components/ClusterLabels';
import { Tooltip } from './components/Tooltip';
import { DetailPanel } from './components/DetailPanel';
import { TimeControl } from './components/TimeControl';
import { ChatBar } from './components/ChatBar';
import { PROJECTS, TIMELINE_HEALTH } from './data/mockData';
import type { ClusterData, HoveredEntity, TerrainLabel } from './types';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<VoxelEngine | null>(null);
  const [hovered, setHovered] = useState<HoveredEntity | null>(null);
  const [selected, setSelected] = useState<ClusterData | null>(null);
  const [timePos, setTimePos] = useState(0.6);
  const [labels, setLabels] = useState<TerrainLabel[]>([]);
  const [highlightedIds, setHighlightedIds] = useState<number[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;
    const engine = new VoxelEngine(
      containerRef.current,
      {
        onHover: (data, lbls) => { setHovered(data); if (lbls) setLabels(lbls); },
        onSelect: (data) => {
          setSelected(data);
          engineRef.current?.select(data ? data.id : -1);
        },
      },
      PROJECTS,
      TIMELINE_HEALTH,
    );
    engineRef.current = engine;
    // Initial labels after a short delay for load animation
    setTimeout(() => { if (engine) setLabels(engine.getLabels()); }, 2000);
    return () => engine.dispose();
  }, []);

  useEffect(() => {
    engineRef.current?.setTime(timePos);
    setTimeout(() => {
      if (engineRef.current) setLabels(engineRef.current.getLabels());
    }, 600);
  }, [timePos]);

  const handleClose = useCallback(() => {
    setSelected(null);
    engineRef.current?.select(-1);
  }, []);

  return (
    <div ref={containerRef} style={{
      position: 'relative', width: '100vw', height: '100vh', background: '#FAF8F6', overflow: 'hidden'
    }}>
      <div className="fade-edges" />
      <ClusterLabels labels={labels} zoom={engineRef.current?.scrollZoom || 1} highlightedIds={highlightedIds} />
      <MetricsBar timePos={timePos} />
      <Tooltip data={hovered} />
      <DetailPanel data={selected} onClose={handleClose} />
      <TimeControl value={timePos} onChange={setTimePos} />
      <ChatBar onHighlight={setHighlightedIds} />
    </div>
  );
}
