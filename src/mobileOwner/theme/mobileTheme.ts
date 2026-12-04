import { Platform, type ViewStyle } from 'react-native';
import type { AppThemeMode } from '../../context/ThemeContext';

export interface MobileThemeTokens {
  canvasBg: string;
  cardBg: string;
  cardBorder: string;
  subtleBg: string;
  dockBg: string;
  dockBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  hairlineWidth: number;
  radiusCard: number;
}

export const withAlpha = (hex: string, alpha: number): string => {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(37, 99, 235, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const getMobileThemeTokens = (
  mode: AppThemeMode,
  accentHex?: string
): MobileThemeTokens => {
  const accent = accentHex && accentHex.trim() ? accentHex.trim() : '#2563EB';

  if (mode === 'black') {
    return {
      canvasBg: '#000000',
      cardBg: '#0F0F14',
      cardBorder: '#23232E',
      subtleBg: '#181822',
      dockBg: 'rgba(15, 15, 20, 0.64)',
      dockBorder: 'rgba(255, 255, 255, 0.16)',
      textPrimary: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textMuted: '#94A3B8',
      accent,
      accentSoft: withAlpha(accent, 0.18),
      accentBorder: accent,
      hairlineWidth: 1,
      radiusCard: 20,
    };
  }

  if (mode === 'dark') {
    return {
      canvasBg: '#0B1120',
      cardBg: '#131D31',
      cardBorder: '#22324F',
      subtleBg: '#1E2B45',
      dockBg: 'rgba(19, 29, 49, 0.66)',
      dockBorder: 'rgba(255, 255, 255, 0.15)',
      textPrimary: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textMuted: '#94A3B8',
      accent,
      accentSoft: withAlpha(accent, 0.18),
      accentBorder: accent,
      hairlineWidth: 1,
      radiusCard: 20,
    };
  }

  return {
    canvasBg: '#F8FAFC',
    cardBg: '#FFFFFF',
    cardBorder: '#E2E8F0',
    subtleBg: '#F1F5F9',
    dockBg: 'rgba(255, 255, 255, 0.72)',
    dockBorder: 'rgba(15, 23, 42, 0.10)',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#64748B',
    accent,
    accentSoft: withAlpha(accent, 0.12),
    accentBorder: accent,
    hairlineWidth: 1,
    radiusCard: 20,
  };
};

export const softShadowPreset: ViewStyle = Platform.select({
  ios: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  android: { elevation: 0 },
  default: {
    boxShadow: 'none',
  } as ViewStyle,
}) as ViewStyle;

export const formatRupees = (paiseOrRupees: number, isPaise = false): string => {
  const val = isPaise ? paiseOrRupees / 100 : paiseOrRupees;
  return `₹${Math.round(val || 0).toLocaleString('en-IN')}`;
};