export type ThemePreset = 'charcoal' | 'obsidian' | 'blueprint';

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
  accentBlueSoft: string;
  accentPurpleSoft: string;
  success: string;
  warning: string;
  danger: string;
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
    accentBlueSoft: 'rgba(59, 130, 246, 0.14)',
    accentPurpleSoft: 'rgba(139, 92, 246, 0.14)',
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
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
    accentBlueSoft: 'rgba(96, 165, 250, 0.14)',
    accentPurpleSoft: 'rgba(167, 139, 250, 0.14)',
    success: '#34D399',
    warning: '#FBBF24',
    danger: '#F87171',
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
    accentBlueSoft: 'rgba(56, 189, 248, 0.16)',
    accentPurpleSoft: 'rgba(129, 140, 248, 0.16)',
    success: '#2DD4BF',
    warning: '#FBBF24',
    danger: '#FB7185',
    blueprintBg: '#0B1324',
    blueprintGrid: '#1B2E4E',
    blueprintLine: '#38BDF8',
  },
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
} as const;

export const RADII = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
} as const;
