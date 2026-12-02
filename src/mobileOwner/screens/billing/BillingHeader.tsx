import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { History, ShoppingBag } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { BUSINESS_CONFIG } from '../../../config/business.config';
import type { MobileThemeTokens } from '../../theme/mobileTheme';
import type { BillingStep } from './types';

interface Props {
  tokens: MobileThemeTokens;
  currentStep: BillingStep;
  cartCount: number;
  onOpenCart: () => void;
  onOpenHistory: () => void;
}

export const BillingHeader: React.FC<Props> = ({
  tokens,
  currentStep,
  cartCount,
  onOpenCart,
  onOpenHistory,
}) => {
  const { t } = useLanguage();

  const title =
    currentStep === 'catalog'
      ? t('New Invoice', 'नया बिल')
      : currentStep === 'cart'
        ? t('Review & Checkout', 'बिल समीक्षा')
        : t('Invoice Generated', 'बिल तैयार');

  return (
    <View style={styles.container}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={[styles.subText, { color: tokens.textMuted }]}>
          {BUSINESS_CONFIG?.name || 'AJIT ENTERPRISES'}
        </Text>
        <Text numberOfLines={1} style={[styles.title, { color: tokens.textPrimary }]}>
          {title}
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onOpenHistory}
          style={[
            styles.iconBtn,
            { backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder, borderWidth: tokens.hairlineWidth },
          ]}
        >
          <History size={18} color={tokens.textSecondary} />
        </TouchableOpacity>

        {currentStep === 'catalog' && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onOpenCart}
            style={[
              styles.cartBtn,
              { backgroundColor: tokens.accent },
            ]}
          >
            <ShoppingBag size={17} color="#FFFFFF" />
            <Text style={styles.cartCountText}>{cartCount}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 12,
  },
  subText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  cartCountText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});