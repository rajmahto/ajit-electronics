import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  TextInputProps,
  ViewStyle,
} from 'react-native';

export interface SaasPalette {
  isDark: boolean;
  bg: string;
  sidebar: string;
  card: string;
  cardSub: string;
  border: string;
  text: string;
  textSecondary: string;
  muted: string;
  blue: string;
  blueHover: string;
  lightBlue: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
  info: string;
  infoBg: string;
  purple: string;
}

export const createSaasPalette = (
  isDark: boolean,
  customPrimary?: string,
  customText?: string,
  customMuted?: string
): SaasPalette => {
  if (!isDark) {
    return {
      isDark: false,
      bg: '#F4F6FA',
      sidebar: '#FFFFFF',
      card: '#FFFFFF',
      cardSub: '#F8FAFC',
      border: '#E2E8F0',
      text: customText || '#0F172A',
      textSecondary: '#475569',
      muted: customMuted || '#64748B',
      blue: customPrimary || '#2563EB',
      blueHover: '#1D4ED8',
      lightBlue: '#EFF6FF',
      success: '#059669',
      successBg: '#ECFDF5',
      warning: '#D97706',
      warningBg: '#FFFBEB',
      error: '#DC2626',
      errorBg: '#FEF2F2',
      info: '#0284C7',
      infoBg: '#F0F9FF',
      purple: '#7C3AED',
    };
  }

  return {
    isDark: true,
    bg: '#0B1220',
    sidebar: '#0F172A',
    card: '#111C2E',
    cardSub: '#172338',
    border: '#263449',
    text: customText || '#F8FAFC',
    textSecondary: '#CBD5E1',
    muted: customMuted || '#94A3B8',
    blue: customPrimary || '#3B82F6',
    blueHover: '#2563EB',
    lightBlue: 'rgba(59, 130, 246, 0.14)',
    success: '#059669',
    successBg: 'rgba(5, 150, 105, 0.16)',
    warning: '#D97706',
    warningBg: 'rgba(217, 119, 6, 0.16)',
    error: '#DC2626',
    errorBg: 'rgba(220, 38, 38, 0.16)',
    info: '#0284C7',
    infoBg: 'rgba(2, 132, 199, 0.16)',
    purple: '#7C3AED',
  };
};

export const SaasCard: React.FC<{
  palette: SaasPalette;
  style?: ViewStyle;
  children: React.ReactNode;
}> = ({ palette, style, children }) => (
  <View
    style={[
      styles.card,
      { backgroundColor: palette.card, borderColor: palette.border },
      style,
    ]}
  >
    {children}
  </View>
);

export type PillTone = 'blue' | 'green' | 'orange' | 'red' | 'info' | 'neutral';

export const SaasPill: React.FC<{
  label: string;
  tone?: PillTone;
  palette: SaasPalette;
}> = ({ label, tone = 'neutral', palette }) => {
  const toneMap: Record<PillTone, { fg: string; bg: string; bd: string }> = {
    blue: {
      fg: palette.blue,
      bg: palette.lightBlue,
      bd: palette.blue,
    },
    green: {
      fg: palette.success,
      bg: palette.successBg,
      bd: palette.success,
    },
    orange: {
      fg: palette.warning,
      bg: palette.warningBg,
      bd: palette.warning,
    },
    red: {
      fg: palette.error,
      bg: palette.errorBg,
      bd: palette.error,
    },
    info: {
      fg: palette.info,
      bg: palette.infoBg,
      bd: palette.info,
    },
    neutral: {
      fg: palette.textSecondary,
      bg: palette.cardSub,
      bd: palette.border,
    },
  };

  const tStyle = toneMap[tone];

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: tStyle.bg, borderColor: tStyle.bd },
      ]}
    >
      <Text style={[styles.pillText, { color: tStyle.fg }]}>{label}</Text>
    </View>
  );
};

export const SaasButton: React.FC<{
  title: string;
  onPress: () => void;
  palette: SaasPalette;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
}> = ({
  title,
  onPress,
  palette,
  variant = 'primary',
  disabled = false,
  icon,
  style,
}) => {
  const getContainerStyle = (): ViewStyle => {
    if (variant === 'secondary') {
      return {
        backgroundColor: palette.card,
        borderColor: palette.border,
        borderWidth: 1,
      };
    }
    if (variant === 'danger') {
      return {
        backgroundColor: palette.errorBg,
        borderColor: palette.error,
        borderWidth: 1,
      };
    }
    if (variant === 'ghost') {
      return {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
      };
    }
    return {
      backgroundColor: palette.blue,
      borderColor: palette.blue,
      borderWidth: 1,
    };
  };

  const getTextColor = (): string => {
    if (variant === 'primary') return '#FFFFFF';
    if (variant === 'danger') return palette.error;
    return palette.text;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.btn,
        getContainerStyle(),
        disabled && styles.btnDisabled,
        style,
      ]}
    >
      {icon}
      <Text style={[styles.btnText, { color: getTextColor() }]}>{title}</Text>
    </TouchableOpacity>
  );
};

export const SaasField: React.FC<
  TextInputProps & {
    label?: string;
    required?: boolean;
    errorText?: string;
    palette: SaasPalette;
    containerStyle?: ViewStyle;
  }
> = ({ label, required, errorText, palette, containerStyle, style, ...rest }) => (
  <View style={[styles.fieldWrap, containerStyle]}>
    {label ? (
      <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
        {label}
        {required ? <Text style={{ color: palette.error }}> *</Text> : null}
      </Text>
    ) : null}
    <TextInput
      placeholderTextColor={palette.muted}
      style={[
        styles.input,
        {
          backgroundColor: palette.cardSub,
          borderColor: errorText ? palette.error : palette.border,
          color: palette.text,
        },
        style,
      ]}
      {...rest}
    />
    {errorText ? (
      <Text style={[styles.errorMsg, { color: palette.error }]}>{errorText}</Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  btn: {
    minHeight: 42,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  fieldWrap: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '500',
  },
  errorMsg: {
    fontSize: 12,
    fontWeight: '600',
  },
});