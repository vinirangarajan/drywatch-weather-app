import { ColorSchemeName } from 'react-native';
import { ThemeMode } from './types/weather';

export interface ThemeColors {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryLight: string;
  safeBg: string;
  safeBorder: string;
  safeText: string;
  cautionBg: string;
  cautionBorder: string;
  cautionText: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
}

export const LIGHT_COLORS: ThemeColors = {
  isDark: false,
  bg: '#F4F7FB',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF2F7',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  border: '#E2E8F0',
  primary: '#0284C7',
  primaryLight: '#E0F2FE',
  safeBg: '#ECFDF5',
  safeBorder: '#6EE7B7',
  safeText: '#065F46',
  cautionBg: '#FFFBEB',
  cautionBorder: '#FCD34D',
  cautionText: '#92400E',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FCA5A5',
  dangerText: '#991B1B',
};

export const DARK_COLORS: ThemeColors = {
  isDark: true,
  bg: '#0B1120',
  surface: '#111827',
  surfaceMuted: '#1E293B',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  border: '#1F2937',
  primary: '#38BDF8',
  primaryLight: '#0C4A6E',
  safeBg: '#064E3B',
  safeBorder: '#10B981',
  safeText: '#A7F3D0',
  cautionBg: '#451A03',
  cautionBorder: '#F59E0B',
  cautionText: '#FDE68A',
  dangerBg: '#450A0A',
  dangerBorder: '#EF4444',
  dangerText: '#FECACA',
};

export function resolveThemeColors(
  mode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined
): ThemeColors {
  if (mode === 'dark') return DARK_COLORS;
  if (mode === 'light') return LIGHT_COLORS;
  return systemScheme === 'dark' ? DARK_COLORS : LIGHT_COLORS;
}
