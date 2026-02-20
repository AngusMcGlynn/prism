import * as THREE from 'three';
import { Noise } from './Noise';
import { VOXEL_VERT, VOXEL_FRAG } from './shaders';
import type { ClusterData, TerrainConfig, EngineCallbacks, TerrainLabel } from '../types';
import { DEFAULT_TERRAIN_CONFIG } from '../types';

export class VoxelEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private noise: Noise;
  private clusters: ClusterData[];
  private timelineData: number[][];

  // Config
  private GRID: number;
  private TERRAIN_SIZE: number;
  private COL_SIZE: number;
  private GAP_RATIO: number;
  private COL_WIDTH: number;
  private MAX_HEIGHT: number;
  private FADE_ZONE: number;
  private columnCount: number;

  // Column data arrays
  private targetHeights: Float32Array;
  private currentHeights: Float32Array;
  private prevHeights: Float32Array;
  private rawHeights: Float32Array;
  private fadeFactor: Float32Array;
  private colPositions: Float32Array;
  private delays: Float32Array;
  private clusterIds: Int8Array;
  private activeCol: Uint8Array;
  private aoData: Float32Array;
  private _currentHealth: number[] | null;
  private _clusterAspects: number[];
  private _clusterAngles: number[];

  // Ripple / cursor
  private ripple: Float32Array;
  private _cursorWorldX: number;
  private _cursorWorldZ: number;
  private _cursorOnTerrain: boolean;

  // Selection / hover
  hoveredClusterId: number;
  selectedId: number;
  scrollZoom: number;

  // Camera
  private parallax: { x: number; z: number };
  private targetParallax: { x: number; z: number };
  private defaultCamPos: THREE.Vector3;
  private baseCamPos: THREE.Vector3;
  private camTargetPos: THREE.Vector3;
  private camLookTarget: THREE.Vector3;
  private currentLookAt: THREE.Vector3;

  // Timing
  private loadTime: number;
  private loaded: boolean;
  private maxDelay: number;
  private transitioning: boolean;
  private transitionStart: number;
  private _lastHoverTime: number;
  private _disposed: boolean;
  private _aoFrame: number;

  // Three.js objects
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private basePlane!: THREE.Mesh;
  private glowMesh!: THREE.Mesh;
  private mesh!: THREE.InstancedMesh;
  private dummy!: THREE.Object3D;
  private uniforms!: Record<string, { value: unknown }>;
  private colorAttr!: THREE.InstancedBufferAttribute;
  private aoAttr!: THREE.InstancedBufferAttribute;

  // Event handlers (stored for cleanup)
  private _onMove!: (e: MouseEvent) => void;
  private _onClick!: () => void;
  private _onWheel!: (e: WheelEvent) => void;
  private _onResize!: () => void;
  private _onLeave!: () => void;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    clusters: ClusterData[],
    timelineData: number[][],
    config: TerrainConfig = DEFAULT_TERRAIN_CONFIG
  ) {
    this.container = container;
    this.cb = callbacks;
    this.clusters = clusters;
    this.timelineData = timelineData;
    this.noise = new Noise(config.noiseSeed);

    this.GRID = config.grid;
    this.TERRAIN_SIZE = config.terrainSize;
    this.COL_SIZE = this.TERRAIN_SIZE / this.GRID;
    this.GAP_RATIO = config.gapRatio;
    this.COL_WIDTH = this.COL_SIZE * (1 - this.GAP_RATIO);
    this.MAX_HEIGHT = config.maxHeight;
    this.FADE_ZONE = config.fadeZone;
    this.columnCount = this.GRID * this.GRID;

    this.targetHeights = new Float32Array(this.columnCount);
    this.currentHeights = new Float32Array(this.columnCount);
    this.prevHeights = new Float32Array(this.columnCount);
    this.rawHeights = new Float32Array(this.columnCount);
    this.fadeFactor = new Float32Array(this.columnCount);
    this.colPositions = new Float32Array(this.columnCount * 2);
    this.delays = new Float32Array(this.columnCount);
    this.clusterIds = new Int8Array(this.columnCount);
    this.activeCol = new Uint8Array(this.columnCount);
    this.aoData = new Float32Array(this.columnCount);
    this._currentHealth = null;

    // Per-cluster shape variation: aspect ratios and rotation angles
    // Use provided values or fallback to prototype defaults
    this._clusterAspects = clusters.map((c, i) =>
      c.aspectRatio ?? [1.0, 1.5, 0.7, 1.3, 0.8, 1.0, 1.6, 0.9, 1.2, 1.4][i % 10]
    );
    this._clusterAngles = clusters.map((c, i) =>
      c.angle ?? [0, 0.8, 1.5, 2.3, 0.4, 1.2, 2.8, 0.6, 1.9, 2.1][i % 10]
    );

    this.ripple = new Float32Array(this.columnCount);
    this._cursorWorldX = 0;
    this._cursorWorldZ = 0;
    this._cursorOnTerrain = false;

    this.hoveredClusterId = -1;
    this.selectedId = -1;
    this.scrollZoom = 1.0;
    this.parallax = { x: 0, z: 0 };
    this.targetParallax = { x: 0, z: 0 };
    this.defaultCamPos = new THREE.Vector3(2, 18, 17);
    this.baseCamPos = this.defaultCamPos.clone();
    this.camTargetPos = this.defaultCamPos.clone();
    this.camLookTarget = new THREE.Vector3(0, 0.3, 0);
    this.currentLookAt = new THREE.Vector3(0, 0.3, 0);

    this.loadTime = performance.now() * 0.001;
    this.loaded = false;
    this.maxDelay = 0;
    this.transitioning = false;
    this.transitionStart = 0;
    this._lastHoverTime = 0;
    this._disposed = false;
    this._aoFrame = 0;

    this._setupScene();
    this._initColumns(0.6);
    this._bindEvents();
    this._animate();
  }

  private _setupScene(): void {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    this.camera.position.copy(this.defaultCamPos);
    this.camera.lookAt(0, 0.3, 0);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.setClearColor(0x000000, 0);
    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';

    // Ground shadow beneath grid
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256; shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(128, 128, 30, 128, 128, 120);
    grad.addColorStop(0, 'rgba(80,50,100,0.07)');
    grad.addColorStop(0.5, 'rgba(80,50,100,0.04)');
    grad.addColorStop(1, 'rgba(80,50,100,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(24, 24);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotateX(-Math.PI / 2);
    shadowPlane.position.y = -0.02;
    this.scene.add(shadowPlane);

    // Base plane
    const baseMat = new THREE.MeshBasicMaterial({ color: 0xFAF8F6 });
    const baseGeo = new THREE.PlaneGeometry(32, 32);
    this.basePlane = new THREE.Mesh(baseGeo, baseMat);
    this.basePlane.rotateX(-Math.PI / 2);
    this.basePlane.position.y = -0.005;
    this.scene.add(this.basePlane);

    // Hover glow disc
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128; glowCanvas.height = 128;
    const gctx = glowCanvas.getContext('2d')!;
    const gg = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gg.addColorStop(0, 'rgba(155,135,245,0.18)');
    gg.addColorStop(0.4, 'rgba(155,135,245,0.06)');
    gg.addColorStop(1, 'rgba(155,135,245,0)');
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 128, 128);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const glowGeo = new THREE.PlaneGeometry(1, 1);
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false });
    this.glowMesh = new THREE.Mesh(glowGeo, glowMat);
    this.glowMesh.rotateX(-Math.PI / 2);
    this.glowMesh.position.y = 0.02;
    (this.glowMesh.material as THREE.MeshBasicMaterial).opacity = 0;
    this.glowMesh.visible = false;
    this.scene.add(this.glowMesh);
  }

  private _interpolateHealth(t: number): number[] {
    const data = this.timelineData;
    const n = data.length - 1;
    const seg = t * n;
    const i = Math.min(Math.floor(seg), n - 1);
    const f = seg - i;
    const s = f * f * (3 - 2 * f);
    return data[i].map((v, j) => v + (data[Math.min(i + 1, n)][j] - v) * s);
  }

  private _sampleHeight(x: number, z: number, healthScores: number[]): number {
    let h = 0.08;
    h += (this.noise.noise2D(x * 0.5 + 5.3, z * 0.5 + 2.7) * 0.5 + 0.5) * 0.06;
    for (let k = 0; k < this.clusters.length; k++) {
      const p = this.clusters[k];
      const hs = healthScores[k];
      let dx = x - p.cx, dz = z - p.cz;
      // Elliptical gaussian: rotate and scale for varied cluster shapes
      const a = this._clusterAngles[k];
      const asp = this._clusterAspects[k];
      const ca = Math.cos(a), sa = Math.sin(a);
      const rx = ca * dx + sa * dz;
      const rz = -sa * dx + ca * dz;
      const r = p.radius * 0.55;
      const sx = r / Math.sqrt(asp), sz = r * Math.sqrt(asp);
      const g = Math.exp(-(rx * rx) / (2 * sx * sx) - (rz * rz) / (2 * sz * sz));
      const contrib = (hs / 100) * this.MAX_HEIGHT;
      h += g * contrib;
      h += g * this.noise.noise2D(x * 0.8 + k * 13.7, z * 0.8 + k * 7.3) * 0.15;
    }
    return Math.max(0.08, h);
  }

  private _findCluster(x: number, z: number): number {
    let bestId = -1, bestInf = 0.12;
    for (let k = 0; k < this.clusters.length; k++) {
      const p = this.clusters[k];
      const d2 = (x - p.cx) ** 2 + (z - p.cz) ** 2;
      const r = p.radius * 0.75;
      const inf = Math.exp(-d2 / (2 * r * r));
      if (inf > bestInf) { bestInf = inf; bestId = k; }
    }
    return bestId;
  }

  private _computeColor(x: number, z: number, normalizedH: number, healthScores: number[]): [number, number, number] {
    // Weighted blend of ALL nearby cluster colors (flowing gradient, not zones)
    let totalWeight = 0;
    let wr = 0, wg = 0, wb = 0;

    for (let k = 0; k < this.clusters.length; k++) {
      const p = this.clusters[k];
      const d2 = (x - p.cx) ** 2 + (z - p.cz) ** 2;
      const r = p.radius * 0.7;
      const inf = Math.exp(-d2 / (2 * r * r));
      if (inf < 0.01) continue;

      // Per-cluster signal color based on health
      const h = healthScores[k] / 100;
      let cr: number, cg: number, cb: number;
      if (h >= 0.75) {
        // Healthy: violet #9b87f5
        cr = 0.608; cg = 0.529; cb = 0.961;
      } else if (h >= 0.55) {
        // At-risk: lerp violet -> pink #F2A7C3
        const t = (h - 0.55) / 0.20;
        cr = 0.949 + (0.608 - 0.949) * t;
        cg = 0.655 + (0.529 - 0.655) * t;
        cb = 0.765 + (0.961 - 0.765) * t;
      } else {
        // Problem: lerp deep rose #D4648A -> pink
        const t = Math.max(0, h / 0.55);
        cr = 0.831 + (0.949 - 0.831) * t;
        cg = 0.392 + (0.655 - 0.392) * t;
        cb = 0.541 + (0.765 - 0.541) * t;
      }

      wr += inf * cr;
      wg += inf * cg;
      wb += inf * cb;
      totalWeight += inf;
    }

    // Base minimum: light lavender #E8DFF5
    const BASE: [number, number, number] = [0.91, 0.875, 0.961];

    // Signal color from weighted blend of nearby clusters
    let sr: number, sg: number, sb: number;
    if (totalWeight > 0.01) {
      sr = wr / totalWeight;
      sg = wg / totalWeight;
      sb = wb / totalWeight;
    } else {
      sr = BASE[0]; sg = BASE[1]; sb = BASE[2];
    }

    // Strength driven by cluster proximity + column height
    const influence = Math.min(totalWeight * 2.5, 1.0);
    const heightIntensity = 0.30 + 0.70 * Math.pow(normalizedH, 0.65);
    const strength = influence * heightIntensity;

    // Problem areas get extra saturation so they pop
    const clusters = this.clusters;
    const avgHealth = totalWeight > 0.01
      ? (clusters.reduce((s, p, k) => {
          const d2 = (x - p.cx) ** 2 + (z - p.cz) ** 2;
          const r = p.radius * 0.7;
          const inf = Math.exp(-d2 / (2 * r * r));
          return s + inf * healthScores[k];
        }, 0) / totalWeight) / 100
      : 0.5;
    const satBoost = avgHealth < 0.55 ? 1.15 : 1.0;
    const finalStrength = Math.min(strength * satBoost, 1.0);

    return [
      BASE[0] + (sr - BASE[0]) * finalStrength,
      BASE[1] + (sg - BASE[1]) * finalStrength,
      BASE[2] + (sb - BASE[2]) * finalStrength,
    ];
  }

  private _updateNeighborAO(): void {
    const ao = this.aoData;
    const G = this.GRID;
    for (let j = 0; j < G; j++) {
      for (let i = 0; i < G; i++) {
        const idx = j * G + i;
        if (!this.activeCol[idx]) { ao[idx] = 0; continue; }
        const h = this.currentHeights[idx];
        let maxN = 0;
        if (i > 0 && this.activeCol[idx - 1]) maxN = Math.max(maxN, this.currentHeights[idx - 1]);
        if (i < G - 1 && this.activeCol[idx + 1]) maxN = Math.max(maxN, this.currentHeights[idx + 1]);
        if (j > 0 && this.activeCol[idx - G]) maxN = Math.max(maxN, this.currentHeights[idx - G]);
        if (j < G - 1 && this.activeCol[idx + G]) maxN = Math.max(maxN, this.currentHeights[idx + G]);
        ao[idx] = Math.max(0, Math.min(1, (maxN - h) / (this.MAX_HEIGHT * 0.4)));
      }
    }
    if (this.aoAttr) this.aoAttr.needsUpdate = true;
  }

  private _initColumns(timePos: number): void {
    const health = this._interpolateHealth(timePos);
    this._currentHealth = health;
    const geo = new THREE.BoxGeometry(this.COL_WIDTH, 1, this.COL_WIDTH);
    geo.translate(0, 0.5, 0);
    const colors = new Float32Array(this.columnCount * 3);
    const dummy = new THREE.Object3D();

    for (let j = 0; j < this.GRID; j++) {
      for (let i = 0; i < this.GRID; i++) {
        const idx = j * this.GRID + i;
        const x = (i / this.GRID - 0.5) * this.TERRAIN_SIZE + this.COL_SIZE * 0.5;
        const z = (j / this.GRID - 0.5) * this.TERRAIN_SIZE + this.COL_SIZE * 0.5;
        this.colPositions[idx * 2] = x;
        this.colPositions[idx * 2 + 1] = z;

        // Edge fade: easeOut from edge to inner
        const fadeWidth = this.GRID * this.FADE_ZONE;
        const tX = Math.min(Math.min(i, this.GRID - 1 - i) / fadeWidth, 1);
        const tZ = Math.min(Math.min(j, this.GRID - 1 - j) / fadeWidth, 1);
        const fadeX = tX >= 1 ? 1 : tX * tX * (3 - 2 * tX);
        const fadeZ = tZ >= 1 ? 1 : tZ * tZ * (3 - 2 * tZ);
        const fade = fadeX * fadeZ;
        this.fadeFactor[idx] = fade;

        this.activeCol[idx] = 1;
        const rawH = this._sampleHeight(x, z, health);
        this.rawHeights[idx] = rawH;
        this.targetHeights[idx] = rawH * fade;
        this.currentHeights[idx] = 0.01;

        const dist = Math.hypot(x, z);
        this.delays[idx] = dist * 0.08;
        if (this.delays[idx] > this.maxDelay) this.maxDelay = this.delays[idx];

        this.clusterIds[idx] = this._findCluster(x, z);

        // Use unfaded height for color saturation, then blend toward BG
        const nh = Math.min(1, Math.max(0, (rawH - 0.08) / (this.MAX_HEIGHT - 0.08)));
        const [cr, cg, cb] = this._computeColor(x, z, nh, health);
        const BG_R = 0.98, BG_G = 0.973, BG_B = 0.965;
        colors[idx * 3] = BG_R + (cr - BG_R) * fade;
        colors[idx * 3 + 1] = BG_G + (cg - BG_G) * fade;
        colors[idx * 3 + 2] = BG_B + (cb - BG_B) * fade;
      }
    }

    const colorAttr = new THREE.InstancedBufferAttribute(colors, 3);
    geo.setAttribute('aColor', colorAttr);
    this.colorAttr = colorAttr;

    const aoAttr = new THREE.InstancedBufferAttribute(this.aoData, 1);
    geo.setAttribute('aAO', aoAttr);
    this.aoAttr = aoAttr;

    this.uniforms = {
      uTime: { value: 0 },
      uHoverCenter: { value: new THREE.Vector3(0, 0, 0) },
      uHoverRadius: { value: 2.0 },
      uHoverActive: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: VOXEL_VERT,
      fragmentShader: VOXEL_FRAG,
      uniforms: this.uniforms,
      transparent: false,
      depthWrite: true,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.columnCount);

    // Set initial matrices (all at near-zero height for load animation)
    for (let idx = 0; idx < this.columnCount; idx++) {
      dummy.position.set(this.colPositions[idx * 2], 0, this.colPositions[idx * 2 + 1]);
      dummy.scale.set(1, 0.01, 1);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(idx, dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this._updateNeighborAO();
    this.scene.add(this.mesh);
    this.dummy = dummy;
  }

  private _updateColors(healthScores: number[]): void {
    const arr = this.colorAttr.array as Float32Array;
    const BG_R = 0.98, BG_G = 0.973, BG_B = 0.965;
    for (let idx = 0; idx < this.columnCount; idx++) {
      const x = this.colPositions[idx * 2];
      const z = this.colPositions[idx * 2 + 1];
      const rawH = this.rawHeights[idx];
      const nh = Math.min(1, Math.max(0, (rawH - 0.08) / (this.MAX_HEIGHT - 0.08)));
      const [cr, cg, cb] = this._computeColor(x, z, nh, healthScores);
      const fade = this.fadeFactor[idx];
      arr[idx * 3] = BG_R + (cr - BG_R) * fade;
      arr[idx * 3 + 1] = BG_G + (cg - BG_G) * fade;
      arr[idx * 3 + 2] = BG_B + (cb - BG_B) * fade;
    }
    this.colorAttr.needsUpdate = true;
  }

  setTime(t: number): void {
    const health = this._interpolateHealth(t);
    this._currentHealth = health;
    this.prevHeights = new Float32Array(this.currentHeights);
    for (let idx = 0; idx < this.columnCount; idx++) {
      const x = this.colPositions[idx * 2];
      const z = this.colPositions[idx * 2 + 1];
      const rawH = this._sampleHeight(x, z, health);
      this.rawHeights[idx] = rawH;
      this.targetHeights[idx] = rawH * this.fadeFactor[idx];
    }
    this._updateColors(health);
    this.transitionStart = performance.now() * 0.001;
    this.transitioning = true;
  }

  select(id: number): void {
    if (id >= 0) {
      const p = this.clusters[id];
      this.selectedId = id;
      this.camTargetPos.set(
        this.defaultCamPos.x * 0.5 + p.cx * 0.25,
        this.defaultCamPos.y * 0.7,
        this.defaultCamPos.z * 0.5 + p.cz * 0.25
      );
      this.camLookTarget.set(p.cx * 0.5, 0.3, p.cz * 0.5);
    } else {
      this.selectedId = -1;
      const z = this.scrollZoom;
      this.camTargetPos.set(this.defaultCamPos.x / z, this.defaultCamPos.y / z, this.defaultCamPos.z / z);
      this.camLookTarget.set(0, 0.3, 0);
    }
  }

  getLabels(): TerrainLabel[] {
    const labels: TerrainLabel[] = [];
    const rect = this.renderer.domElement.getBoundingClientRect();
    for (const p of this.clusters) {
      let peakH = 0;
      for (let idx = 0; idx < this.columnCount; idx++) {
        if (this.clusterIds[idx] === p.id && this.currentHeights[idx] > peakH) {
          peakH = this.currentHeights[idx];
        }
      }
      const labelWp = new THREE.Vector3(p.cx, peakH + 0.6, p.cz);
      labelWp.project(this.camera);
      const peakWp = new THREE.Vector3(p.cx, peakH + 0.05, p.cz);
      peakWp.project(this.camera);
      if (labelWp.z > 1) continue;
      labels.push({
        id: p.id,
        name: p.name.length > 22 ? p.name.split(' ').slice(0, 2).join(' ') : p.name,
        health: p.health,
        sx: (labelWp.x * 0.5 + 0.5) * rect.width,
        sy: (-labelWp.y * 0.5 + 0.5) * rect.height,
        peakSy: (-peakWp.y * 0.5 + 0.5) * rect.height,
      });
    }
    return labels;
  }

  private _bindEvents(): void {
    const el = this.renderer.domElement;
    this._onMove = (e: MouseEvent) => {
      const now = performance.now();
      if (now - this._lastHoverTime < 35) return;
      this._lastHoverTime = now;
      const rect = el.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const my = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.targetParallax.x = mx * 0.2;
      this.targetParallax.z = my * 0.12;
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(mx, my), this.camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pt = new THREE.Vector3();
      if (!ray.ray.intersectPlane(plane, pt)) { this._cursorOnTerrain = false; this._setHover(null, rect); return; }
      this._cursorWorldX = pt.x;
      this._cursorWorldZ = pt.z;
      this._cursorOnTerrain = true;
      let best: ClusterData | null = null, bestDist = Infinity;
      for (const p of this.clusters) {
        const d = Math.hypot(pt.x - p.cx, pt.z - p.cz);
        if (d < p.radius * 1.6 && d < bestDist) { bestDist = d; best = p; }
      }
      this._setHover(best, rect);
    };
    this._onClick = () => {
      if (this.hoveredClusterId >= 0) {
        this.cb.onSelect(this.clusters[this.hoveredClusterId]);
      } else {
        this.cb.onSelect(null);
      }
    };
    this._onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.scrollZoom = Math.max(0.6, Math.min(2.0, this.scrollZoom + e.deltaY * 0.001));
      if (this.selectedId < 0) {
        const z = this.scrollZoom;
        this.camTargetPos.set(this.defaultCamPos.x / z, this.defaultCamPos.y / z, this.defaultCamPos.z / z);
      }
    };
    this._onResize = () => {
      const w = this.container.clientWidth, h = this.container.clientHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    this._onLeave = () => { this._cursorOnTerrain = false; };
    el.addEventListener('mousemove', this._onMove);
    el.addEventListener('mouseleave', this._onLeave);
    el.addEventListener('click', this._onClick);
    el.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('resize', this._onResize);
  }

  private _setHover(project: ClusterData | null, rect: DOMRect): void {
    if (project) {
      this.hoveredClusterId = project.id;
      (this.uniforms.uHoverCenter.value as THREE.Vector3).set(project.cx, 0, project.cz);
      this.uniforms.uHoverRadius.value = project.radius;
      let peakH = 0;
      for (let idx = 0; idx < this.columnCount; idx++) {
        if (this.clusterIds[idx] === project.id && this.currentHeights[idx] > peakH)
          peakH = this.currentHeights[idx];
      }
      const wp = new THREE.Vector3(project.cx, peakH * 0.7, project.cz);
      wp.project(this.camera);
      const sx = (wp.x * 0.5 + 0.5) * rect.width + rect.left;
      const sy = (-wp.y * 0.5 + 0.5) * rect.height + rect.top;
      this.cb.onHover({ ...project, sx, sy }, this.getLabels());
    } else {
      this.hoveredClusterId = -1;
      this.cb.onHover(null, this.getLabels());
    }
  }

  private _animate(): void {
    if (this._disposed) return;
    requestAnimationFrame(() => this._animate());
    const time = performance.now() * 0.001;
    const loadElapsed = time - this.loadTime;
    const transElapsed = this.transitioning ? time - this.transitionStart : 999;

    this.uniforms.uTime.value = time;

    // Hover uniform + glow
    if (this.hoveredClusterId >= 0) {
      (this.uniforms.uHoverActive.value as number) += (1 - (this.uniforms.uHoverActive.value as number)) * 0.14;
      const p = this.clusters[this.hoveredClusterId];
      this.glowMesh.visible = true;
      this.glowMesh.position.x += (p.cx - this.glowMesh.position.x) * 0.12;
      this.glowMesh.position.z += (p.cz - this.glowMesh.position.z) * 0.12;
      const gs = p.radius * 4;
      this.glowMesh.scale.x += (gs - this.glowMesh.scale.x) * 0.10;
      this.glowMesh.scale.y += (gs - this.glowMesh.scale.y) * 0.10;
      const mat = this.glowMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.min(mat.opacity + 0.06, 1.0);
    } else {
      (this.uniforms.uHoverActive.value as number) *= 0.86;
      const mat = this.glowMesh.material as THREE.MeshBasicMaterial;
      mat.opacity *= 0.88;
      if (mat.opacity < 0.01) this.glowMesh.visible = false;
    }

    // Camera
    this.parallax.x += (this.targetParallax.x - this.parallax.x) * 0.04;
    this.parallax.z += (this.targetParallax.z - this.parallax.z) * 0.04;
    this.baseCamPos.lerp(this.camTargetPos, 0.035);
    this.camera.position.set(
      this.baseCamPos.x + this.parallax.x,
      this.baseCamPos.y,
      this.baseCamPos.z + this.parallax.z
    );
    this.currentLookAt.lerp(this.camLookTarget, 0.035);
    this.camera.lookAt(this.currentLookAt);

    // Ambient cursor ripple
    const rip = this.ripple;
    for (let k = 0; k < this.columnCount; k++) rip[k] *= 0.91;
    if (this._cursorOnTerrain) {
      const half = this.TERRAIN_SIZE * 0.5;
      const gi = Math.round(((this._cursorWorldX + half) / this.TERRAIN_SIZE) * this.GRID - 0.5);
      const gj = Math.round(((this._cursorWorldZ + half) / this.TERRAIN_SIZE) * this.GRID - 0.5);
      const RR = 10;
      const sigma = this.COL_SIZE * RR * 0.4;
      const s2 = 2 * sigma * sigma;
      const iMin = Math.max(0, gi - RR), iMax = Math.min(this.GRID - 1, gi + RR);
      const jMin = Math.max(0, gj - RR), jMax = Math.min(this.GRID - 1, gj + RR);
      for (let j = jMin; j <= jMax; j++) {
        for (let i = iMin; i <= iMax; i++) {
          const idx = j * this.GRID + i;
          const dx = this.colPositions[idx * 2] - this._cursorWorldX;
          const dz = this.colPositions[idx * 2 + 1] - this._cursorWorldZ;
          const g = Math.exp(-(dx * dx + dz * dz) / s2);
          const t = g * 0.07;
          if (t > rip[idx]) rip[idx] += (t - rip[idx]) * 0.20;
        }
      }
    }

    // Update column heights
    const dummy = this.dummy;
    let needsUpdate = false;

    for (let idx = 0; idx < this.columnCount; idx++) {
      let target = this.targetHeights[idx];

      // Ambient ripple (stacks with all other effects)
      target *= (1 + rip[idx]);

      // Hover lift
      if (this.hoveredClusterId >= 0 && this.clusterIds[idx] === this.hoveredClusterId) {
        target *= 1.10;
      }

      // Breathing for healthy clusters
      if (this.loaded && this.clusterIds[idx] >= 0 && this._currentHealth) {
        const ch = this._currentHealth[this.clusterIds[idx]];
        if (ch > 70) {
          const ci = idx % this.GRID, cj = Math.floor(idx / this.GRID);
          const phase = ci * 0.5 + cj * 0.7 + this.clusterIds[idx] * 3.1;
          target *= 1 + Math.sin(time * 0.4 + phase) * 0.012 * (ch / 100);
        }
      }

      let newH: number;
      if (!this.loaded) {
        // Load: staggered spring rise
        const ct = Math.max(0, loadElapsed - this.delays[idx]);
        const prog = Math.min(ct / 0.9, 1);
        const spring = prog >= 1 ? 1 : 1 - Math.exp(-5 * prog) * Math.cos(prog * Math.PI * 1.5);
        newH = target * spring;
        needsUpdate = true;
      } else if (this.transitioning) {
        // Time change: staggered ease-out
        const ct = Math.max(0, transElapsed - this.delays[idx] * 0.4);
        const prog = Math.min(ct / 0.55, 1);
        const eased = 1 - Math.pow(1 - prog, 3);
        newH = this.prevHeights[idx] + (target - this.prevHeights[idx]) * eased;
        needsUpdate = true;
      } else {
        // Idle: smooth lerp
        const diff = target - this.currentHeights[idx];
        if (Math.abs(diff) > 0.001) {
          newH = this.currentHeights[idx] + diff * 0.09;
          needsUpdate = true;
        } else {
          newH = target;
        }
      }

      this.currentHeights[idx] = newH;
      const h = Math.max(0.01, newH);
      dummy.position.set(this.colPositions[idx * 2], 0, this.colPositions[idx * 2 + 1]);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(idx, dummy.matrix);
    }

    if (needsUpdate) {
      this.mesh.instanceMatrix.needsUpdate = true;
      // Update neighbor AO every 4th frame during animations for performance
      if (++this._aoFrame % 4 === 0) this._updateNeighborAO();
    }

    if (!this.loaded && loadElapsed > this.maxDelay + 1.2) this.loaded = true;
    if (this.transitioning && transElapsed > this.maxDelay * 0.4 + 0.8) this.transitioning = false;

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this._disposed = true;
    this.renderer.domElement.removeEventListener('mousemove', this._onMove);
    this.renderer.domElement.removeEventListener('mouseleave', this._onLeave);
    this.renderer.domElement.removeEventListener('click', this._onClick);
    this.renderer.domElement.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
