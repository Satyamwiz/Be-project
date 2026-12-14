export type ThemePreset = 'charcoal' | 'obsidian' | 'blueprint';
export type MeasurementUnit = 'meters' | 'feet';

export type AppRoute =
  | 'home'
  | 'scan'
  | 'configure'
  | 'blueprint'
  | 'model3d'
  | 'history'
  | 'settings';

export interface ThemePalette {
  id: ThemePreset;
  label: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentBlue: string;
  accentPurple: string;
  blueprintBg: string;
  blueprintGrid: string;
  blueprintLine: string;
}

export const THEMES: Record<ThemePreset, ThemePalette> = {
  charcoal: {
    id: 'charcoal',
    label: 'Dark Charcoal',
    background: '#111318',
    surface: '#191C24',
    surfaceElevated: '#212530',
    border: '#2B3140',
    textPrimary: '#F3F5F9',
    textSecondary: '#B3BAC8',
    textMuted: '#788296',
    accentBlue: '#3B82F6',
    accentPurple: '#8B5CF6',
    blueprintBg: '#0E121A',
    blueprintGrid: '#1D2536',
    blueprintLine: '#60A5FA',
  },
  obsidian: {
    id: 'obsidian',
    label: 'Midnight Slate',
    background: '#0B0D12',
    surface: '#131720',
    surfaceElevated: '#1A202C',
    border: '#262E3D',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#64748B',
    accentBlue: '#60A5FA',
    accentPurple: '#A78BFA',
    blueprintBg: '#090D16',
    blueprintGrid: '#172033',
    blueprintLine: '#93C5FD',
  },
  blueprint: {
    id: 'blueprint',
    label: 'Studio Blueprint',
    background: '#0F172A',
    surface: '#172136',
    surfaceElevated: '#1E2B45',
    border: '#2D3E5E',
    textPrimary: '#F1F5F9',
    textSecondary: '#BFDBFE',
    textMuted: '#7D93B8',
    accentBlue: '#38BDF8',
    accentPurple: '#818CF8',
    blueprintBg: '#0B1324',
    blueprintGrid: '#1B2E4E',
    blueprintLine: '#38BDF8',
  },
};

export interface ScanStageDefinition {
  stepNumber: number;
  title: string;
  detail: string;
  durationMs: number;
}

export const SCAN_STAGES: ScanStageDefinition[] = [
  {
    stepNumber: 1,
    title: 'Initializing camera',
    detail: 'Opening optical feed and checking sensor readiness',
    durationMs: 750,
  },
  {
    stepNumber: 2,
    title: 'Capturing room frames',
    detail: 'Sampling reference keyframes along perimeter sweep',
    durationMs: 1100,
  },
  {
    stepNumber: 3,
    title: 'Processing captured frames',
    detail: 'Simulated keypoint alignment across sample frames',
    durationMs: 950,
  },
  {
    stepNumber: 4,
    title: 'Estimating room geometry',
    detail: 'Loading editable prototype sample dimensions (5.2m × 4.0m × 3.0m)',
    durationMs: 1000,
  },
  {
    stepNumber: 5,
    title: 'Generating 2D blueprint',
    detail: 'Building vector walls, openings, and CAD dimensions',
    durationMs: 800,
  },
  {
    stepNumber: 6,
    title: 'Generating 3D model',
    detail: 'Constructing interactive 3D architectural mesh',
    durationMs: 800,
  },
];

export interface RoomScan {
  id: string;
  name: string;
  length: number;
  width: number;
  height: number;
  area: number;
  volume: number;
  doors: number;
  windows: number;
  createdAt: string;
  updatedAt: string;
  captureMode: 'simulated-prototype' | 'manual-edit';
}

export interface AppSettings {
  theme: ThemePreset;
  unit: MeasurementUnit;
  showBlueprintGrid: boolean;
  show3DDimensions: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'charcoal',
  unit: 'meters',
  showBlueprintGrid: true,
  show3DDimensions: true,
};

export function calculateRoomMetrics(length: number, width: number, height: number) {
  const safeL = Math.max(1.0, Math.min(30, Number.isFinite(length) ? length : 5.2));
  const safeW = Math.max(1.0, Math.min(30, Number.isFinite(width) ? width : 4.0));
  const safeH = Math.max(1.8, Math.min(10, Number.isFinite(height) ? height : 3.0));
  return {
    length: Number(safeL.toFixed(2)),
    width: Number(safeW.toFixed(2)),
    height: Number(safeH.toFixed(2)),
    area: Number((safeL * safeW).toFixed(2)),
    volume: Number((safeL * safeW * safeH).toFixed(2)),
  };
}

export function createRoomScan(
  overrides: Partial<Omit<RoomScan, 'id' | 'createdAt' | 'updatedAt' | 'area' | 'volume'>> = {}
): RoomScan {
  const now = new Date().toISOString();
  const base = {
    name: 'Living Room Prototype',
    length: 5.2,
    width: 4.0,
    height: 3.0,
    doors: 1,
    windows: 2,
    captureMode: 'simulated-prototype' as const,
    ...overrides,
  };
  const metrics = calculateRoomMetrics(base.length, base.width, base.height);
  return {
    id: `room_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: base.name.trim() || 'Scanned Room',
    ...metrics,
    doors: Math.max(0, Math.min(8, Math.round(base.doors))),
    windows: Math.max(0, Math.min(12, Math.round(base.windows))),
    createdAt: now,
    updatedAt: now,
    captureMode: base.captureMode,
  };
}

export function formatLength(meters: number, unit: MeasurementUnit): string {
  if (unit === 'feet') return `${(meters * 3.28084).toFixed(2)} ft`;
  return `${meters.toFixed(2)} m`;
}

export function formatArea(sqMeters: number, unit: MeasurementUnit): string {
  if (unit === 'feet') return `${(sqMeters * 10.7639).toFixed(1)} sq ft`;
  return `${sqMeters.toFixed(2)} m²`;
}
