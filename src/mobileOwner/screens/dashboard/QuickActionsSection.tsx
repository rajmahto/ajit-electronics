import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PackagePlus, Plus, ReceiptText, Wrench } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { type MobileThemeTokens } from '../../theme/mobileTheme';
import type { PrimaryMobileTab } from '../../components/common/FloatingGlassDock';

interface Props {
  tokens: MobileThemeTokens;
  onNavigate: (tab: PrimaryMobileTab, subModule?: string) => void;
}

export const QuickActionsSection: React.FC<Props> = ({ tokens, onNavigate }) => {
  const { t } = useLanguage();

  const actions = [
    {
      label: t('Create Bill', 'नया बिल'),
      Icon: ReceiptText,
      color: tokens.accent,
      onPress: () => onNavigate('billing'),
    },
    {
      label: t('Add Product', 'सामान जोड़ें'),
      Icon: Plus,
      color: '#059669',
      onPress: () => onNavigate('stock', 'add_product'),
    },
    {
      label: t('Add Purchase', 'खरीद दर्ज'),
      Icon: PackagePlus,
      color: '#7C3AED',
      onPress: () => onNavigate('more', 'purchases'),
    },
    {
      label: t('View Repairs', 'रिपेयर देखें'),
      Icon: Wrench,
      color: '#D97706',
      onPress: () => onNavigate('more', 'repairs'),
    },
  ];

  return (
    <View style={styles.grid}>
      {actions.map((act, i) => {
        const IconComponent = act.Icon;
        return (
          <TouchableOpacity
            key={i}
            activeOpacity={0.75}
            onPress={act.onPress}
            style={[
              styles.actionItem,
              {
                backgroundColor: tokens.cardBg,
                borderColor: tokens.cardBorder,
                borderWidth: tokens.hairlineWidth,
                borderRadius: 16,
              },
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: tokens.subtleBg }]}>
              <IconComponent size={18} color={act.color} />
            </View>
            <Text numberOfLines={1} style={[styles.actionLabel, { color: tokens.textPrimary }]}>
              {act.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: 8,
  },
  actionItem: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 74,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
});