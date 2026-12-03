import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BUSINESS_CONFIG } from '../../../config/business.config';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '../../../context/ThemeContext';

interface Props {
  isProductsMode?: boolean;
  onGoHome?: () => void;
}

export const CustomerHeader: React.FC<Props> = ({
  isProductsMode = false,
  onGoHome,
}) => {
  const { t } = useLanguage();
  const { colors, theme, isShopOpen } = useTheme() as any;
  const isDark = theme === 'dark';

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = cfg.name || cfg.tradeName || 'AJIT ENTERPRISES';
  const openStatus: boolean = typeof isShopOpen === 'boolean' ? isShopOpen : true;

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: isDark
            ? 'rgba(15, 23, 42, 0.88)'
            : 'rgba(248, 250, 252, 0.88)',
          borderBottomColor: colors.border,
        },
      ]}
    >
      <TouchableOpacity
        onPress={onGoHome}
        disabled={!onGoHome}
        activeOpacity={0.75}
        style={styles.brandLink}
      >
        <View style={styles.brandDot} />
        <Text numberOfLines={1} style={[styles.brandName, { color: colors.text }]}>
          {shopName.toUpperCase()}
        </Text>
        {isProductsMode && (
          <View style={styles.modeTag}>
            <Text style={styles.modeTagText}>{t('Store', 'स्टोर')}</Text>
          </View>
        )}
      </TouchableOpacity>

      <View
        style={[
          styles.statusBadge,
          {
            backgroundColor: openStatus
              ? isDark
                ? 'rgba(21, 128, 61, 0.18)'
                : '#DCFCE7'
              : isDark
              ? 'rgba(180, 83, 9, 0.18)'
              : '#FEF3C7',
            borderColor: openStatus
              ? 'rgba(21, 128, 61, 0.35)'
              : 'rgba(180, 83, 9, 0.35)',
          },
        ]}
      >
        <View
          style={[
            styles.statusDot,
            { backgroundColor: openStatus ? '#15803D' : '#B45309' },
          ]}
        />
        <Text
          style={[
            styles.statusLabel,
            { color: openStatus ? '#15803D' : '#B45309' },
          ]}
        >
          {openStatus ? t('Open', 'खुला है') : t('Closed', 'बंद है')}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 40,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      } as any,
      default: {},
    }),
  },
  brandLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 8,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  brandName: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  modeTag: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  modeTagText: {
    color: '#1E3A8A',
    fontSize: 10.5,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
});