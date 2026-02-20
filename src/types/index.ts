// ─── Core Types ──────────────────────────────────────────────

export interface ClusterData {
  id: number;
  name: string;
  team: number;
  budgetPct: number;
  daysLeft: number;
  health: number;
  revenue: number;
  utilization: number;
  cx: number;
  cz: number;
  radius: number;
  aspectRatio?: number;
  angle?: number;
}

export interface TerrainConfig {
  grid: number;
  terrainSize: number;
  gapRatio: number;
  maxHeight: number;
  fadeZone: number;
  noiseSeed: number;
}

export const DEFAULT_TERRAIN_CONFIG: TerrainConfig = {
  grid: 128,
  terrainSize: 16,
  gapRatio: 0.06,
  maxHeight: 5.0,
  fadeZone: 0.28,
  noiseSeed: 42,
};

export interface HoveredEntity {
  id: number;
  name: string;
  team: number;
  budgetPct: number;
  daysLeft: number;
  health: number;
  revenue: number;
  utilization: number;
  cx: number;
  cz: number;
  radius: number;
  sx: number;
  sy: number;
}

export interface TerrainLabel {
  id: number;
  name: string;
  health: number;
  sx: number;
  sy: number;
  peakSy: number;
}

export interface EngineCallbacks {
  onHover: (data: HoveredEntity | null, labels: TerrainLabel[]) => void;
  onSelect: (data: ClusterData | null) => void;
}

export interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

export interface MockResponse {
  keywords: string[];
  text: string;
  highlights: number[];
}
