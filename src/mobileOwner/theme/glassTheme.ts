import { Platform, type ViewStyle } from 'react-native';
import type { AppThemeMode } from '../../context/ThemeContext';

export const MOBILE_ACCENT_PRESETS = [
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Violet', hex: '#7C3AED' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Rose', hex: '#E11D48' },
  { name: 'Cyan', hex: '#0891B2' },
] as const;

export interface MobileGlassTheme {
  canvasBg: string;
  subtleSectionBg: string;
  glassBg: string;
  glassBorder: string;
  dockBg: string;
  dockBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  blurTint: 'light' | 'dark' | 'default';
  blurIntensity: number;
  hairlineWidth: number;
}

export const withAlpha = (hex: string, alpha: number): string => {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) {
    return `rgba(37, 99, 235, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) {
    return `rgba(37, 99, 235, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const createMobileGlassTheme = (
  mode: AppThemeMode,
  accentHex?: string
): MobileGlassTheme => {
  const accent = accentHex && accentHex.trim() ? accentHex.trim() : '#2563EB';

  if (mode === 'black') {
    return {
      canvasBg: '#000000',
      subtleSectionBg: '#09090D',
      glassBg: '#121218',
      glassBorder: '#24242E',
      dockBg: 'rgba(20, 20, 26, 0.72)',
      dockBorder: 'rgba(255, 255, 255, 0.16)',
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      accent,
      accentSoft: withAlpha(accent, 0.16),
      accentBorder: accent,
      blurTint: 'dark',
      blurIntensity: 28,
      hairlineWidth: 1,
    };
  }

  if (mode === 'dark') {
    return {
      canvasBg: '#0B1120',
      subtleSectionBg: '#0F172A',
      glassBg: '#162033',
      glassBorder: '#26344D',
      dockBg: 'rgba(18, 28, 46, 0.74)',
      dockBorder: 'rgba(255, 255, 255, 0.15)',
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      accent,
      accentSoft: withAlpha(accent, 0.16),
      accentBorder: accent,
      blurTint: 'dark',
      blurIntensity: 26,
      hairlineWidth: 1,
    };
  }

  return {
    canvasBg: '#FFFFFF',
    subtleSectionBg: '#FFFFFF',
    glassBg: '#FFFFFF',
    glassBorder: '#E2E8F0',
    dockBg: 'rgba(255, 255, 255, 0.76)',
    dockBorder: 'rgba(15, 23, 42, 0.10)',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    accent,
    accentSoft: withAlpha(accent, 0.12),
    accentBorder: accent,
    blurTint: 'light',
    blurIntensity: 30,
    hairlineWidth: 1,
  };
};

export const glassShadowStyle: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.10,
    shadowRadius: 22,
  },
  android: {
    elevation: 5,
  },
  default: {
    boxShadow: '0 10px 28px rgba(15, 23, 42, 0.10)',
  } as ViewStyle,
}) as ViewStyle;