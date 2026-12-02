import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Settings } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '../../../context/ThemeContext';
import { BUSINESS_CONFIG } from '../../../config/business.config';
import { type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  onOpenSettings: () => void;
}

export const DashboardHeader: React.FC<Props> = ({ tokens, onOpenSettings }) => {
  const { t } = useLanguage();
  const { isShopOpen, toggleShopOpen } = useTheme();

  const dateLabel = useMemo(() => {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.leftCol}>
        <Text numberOfLines={1} style={[styles.brandName, { color: tokens.textPrimary }]}>
          {BUSINESS_CONFIG?.name || 'AJIT ENTERPRISES'}
        </Text>
        <Text style={[styles.dateSub, { color: tokens.textSecondary }]}>{dateLabel}</Text>
      </View>

      <View style={styles.rightCol}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={toggleShopOpen}
          style={[
            styles.statusPill,
            {
              backgroundColor: isShopOpen ? 'rgba(5, 150, 105, 0.12)' : 'rgba(220, 38, 38, 0.12)',
              borderColor: isShopOpen ? '#059669' : '#DC2626',
              borderWidth: tokens.hairlineWidth,
            },
          ]}
        >
          <View style={[styles.statusDot, { backgroundColor: isShopOpen ? '#059669' : '#DC2626' }]} />
          <Text style={[styles.statusText, { color: isShopOpen ? '#059669' : '#DC2626' }]}>
            {isShopOpen ? t('Open', 'खुली') : t('Closed', 'बंद')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOpenSettings}
          style={[
            styles.settingsBtn,
            {
              backgroundColor: tokens.cardBg,
              borderColor: tokens.cardBorder,
              borderWidth: tokens.hairlineWidth,
            },
          ]}
        >
          <Settings size={18} color={tokens.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 2,
  },
  leftCol: {
    flex: 1,
    gap: 3,
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  dateSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  statusDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  settingsBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});