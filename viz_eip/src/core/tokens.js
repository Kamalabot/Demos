/**
 * @fileoverview Centralized Design Tokens, Z-Index Planes, Geometry Grid & Theme Palettes.
 *
 * Enforces Section 2.2 (Strict Z-Index Planes) and Section 3 (EIP Visual Grammar)
 * across PixiJS v8 GraphicsContexts, Anime.js v4 timelines, and Augmented HUD overlays.
 */

/**
 * Strict Z-Index rendering planes (Section 2.2).
 * All layers across @viz-eip, @viz-arch, @viz-aws, and @viz-info compose cleanly
 * without Z-fighting when attached to these exact plane integers.
 */
export const Z_PLANES = Object.freeze({
  GRID_BACKDROP: 0,
  STRUCTURAL_BOUNDARIES: 10,
  CHANNELS_PIPES: 20,
  CONTROL_BUS: 21,
  RETURN_PATHS: 22,
  NODES_STATIC: 30,
  ACTIVE_ACTORS: 40,
  PACKET_OVERLAYS: 41,
  AUGMENTED_HUD: 50,
});

/**
 * Standardized stencil dimensions in world pixels (Section 3.1 & Section 5).
 */
export const GEOMETRY_SPECS = Object.freeze({
  EIP_SQUARE: { width: 128, height: 128, radius: 12, strokeWidth: 2 },
  EIP_CHAMBER: { width: 192, height: 128, radius: 12, strokeWidth: 2 },
  ARCH_COMPUTE: { width: 208, height: 152, radius: 14, strokeWidth: 2.5 },
  ARCH_STATE: { width: 208, height: 164, radius: 14, strokeWidth: 2.5 },
  ARCH_BROKER: { width: 272, height: 168, radius: 14, strokeWidth: 2.5 },
  ARCH_MEDIATION: { width: 232, height: 152, radius: 14, strokeWidth: 2.5 },
  ARCH_EDGE: { width: 208, height: 164, radius: 14, strokeWidth: 2.5 },
  ARCH_CACHE: { width: 176, height: 136, radius: 12, strokeWidth: 2 },
  ARCH_SEARCH: { width: 208, height: 152, radius: 14, strokeWidth: 2 },
  ARCH_STREAM: { width: 236, height: 152, radius: 14, strokeWidth: 2 },
  ARCH_ORCHESTRATOR: { width: 236, height: 152, radius: 14, strokeWidth: 2 },
  ARCH_CONSENSUS: { width: 208, height: 168, radius: 16, strokeWidth: 2 },
  ARCH_SIDECAR: { width: 156, height: 152, radius: 12, strokeWidth: 2 },
  PACKET: { width: 52, height: 32, pivotX: 26, pivotY: 16 },
  PORT_RADIUS: 6,
  PORT_VERTICAL_SPACING: 26,
  GRID_STEP: 32,
});

/**
 * Port semantic colors (Section 3.1).
 */
export const PORT_COLORS = Object.freeze({
  IN: 0x38bdf8,      // Cyan: primary ingress
  OUT: 0x22c55e,     // Emerald: healthy egress
  ERR: 0xef4444,     // Crimson: DLQ / Invalid Message diversion
  SIDE_IO: 0xf59e0b, // Amber: enrichment / claim-check / external store
  CTRL: 0xa855f7,    // Purple: Control Bus & dynamic rule injection
});

/**
 * Zoom LOD thresholds (Section 2.4).
 */
export const ZOOM_THRESHOLDS = Object.freeze({
  MACRO_MAX: 0.65,
  MESO_MAX: 1.45,
});

/**
 * Computes supersampled Text rasterization resolution so PixiJS v8 Text
 * stays razor-sharp at 1x, Retina, and zoomed-in Micro (1.75x+) inspection.
 * @returns {number}
 */
export function getCrispTextResolution() {
  const dpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
  return Math.min(4, Math.max(2.5, dpr * 2));
}

/**
 * Theme token registry supporting Dark-HUD (video/studio default) and Light-Print (docs).
 */
export const THEMES = Object.freeze({
  'dark-hud': {
    name: 'dark-hud',
    bgHex: '#0B1020',
    bgColor: 0x0b1020,
    gridMinor: 0x162038,
    gridMajor: 0x1e2c4a,
    nodeFill: 0x131c31,
    nodeHeader: 0x1b2742,
    nodeStroke: 0x334155,
    nodeStrokeActive: 0x38bdf8,
    boundaryFill: 0x0f172a,
    boundaryStroke: 0x2dd4bf,
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    pipeBase: 0x3b4d6b,
    pipeActive: 0x38bdf8,
    pipeReturn: 0x14b8a6,
    pipeControl: 0xa855f7,
    pipeError: 0xef4444,
    healthy: 0x10b981,
    warning: 0xf59e0b,
    critical: 0xef4444,
    command: 0x3b82f6,
    document: 0x10b981,
    event: 0xf59e0b,
    hudCardBg: 'rgba(15, 23, 42, 0.92)',
    hudBorder: '#334155',
  },
  'light-print': {
    name: 'light-print',
    bgHex: '#F8FAFC',
    bgColor: 0xf8fafc,
    gridMinor: 0xe2e8f0,
    gridMajor: 0xcbd5e1,
    nodeFill: 0xffffff,
    nodeHeader: 0xf1f5f9,
    nodeStroke: 0x94a3b8,
    nodeStrokeActive: 0x0284c7,
    boundaryFill: 0xf1f5f9,
    boundaryStroke: 0x0d9488,
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#64748B',
    pipeBase: 0x94a3b8,
    pipeActive: 0x0284c7,
    pipeReturn: 0x0d9488,
    pipeControl: 0x9333ea,
    pipeError: 0xdc2626,
    healthy: 0x059669,
    warning: 0xd97706,
    critical: 0xdc2626,
    command: 0x2563eb,
    document: 0x059669,
    event: 0xd97706,
    hudCardBg: 'rgba(255, 255, 255, 0.95)',
    hudBorder: '#CBD5E1',
  },
});

/**
 * Retrieves the resolved theme object safely, falling back to 'dark-hud'.
 * @param {'dark-hud' | 'light-print'} [themeName='dark-hud']
 */
export function resolveTheme(themeName = 'dark-hud') {
  return THEMES[themeName] ?? THEMES['dark-hud'];
}
