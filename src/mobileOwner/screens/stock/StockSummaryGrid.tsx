import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Boxes, Layers, PackageX } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import type { MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  totalProducts: number;
  totalUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export const StockSummaryGrid: React.FC<Props> = ({
  tokens,
  totalProducts,
  totalUnits,
  lowStockCount,
  outOfStockCount,
}) => {
  const { t } = useLanguage();

  const cards = [
    {
      label: t('Total Products', 'कुल प्रोडक्ट'),
      value: String(totalProducts),
      color: tokens.accent,
      Icon: Layers,
    },
    {
      label: t('Total Stock Units', 'कुल स्टॉक यूनिट'),
      value: String(totalUnits),
      color: '#059669',
      Icon: Boxes,
    },
    {
      label: t('Low Stock', 'कम स्टॉक'),
      value: String(lowStockCount),
      color: '#D97706',
      Icon: AlertTriangle,
    },
    {
      label: t('Out of Stock', 'स्टॉक खत्म'),
      value: String(outOfStockCount),
      color: '#DC2626',
      Icon: PackageX,
    },
  ];

  return (
    <View style={styles.grid}>
      {cards.map((c, idx) => {
        const IconComp = c.Icon;
        return (
          <DashboardCard key={idx} tokens={tokens} style={styles.card}>
            <View style={styles.topRow}>
              <View style={[styles.iconBox, { backgroundColor: tokens.subtleBg }]}>
                <IconComp size={16} color={c.color} />
              </View>
            </View>
            <Text numberOfLines={1} style={[styles.val, { color: tokens.textPrimary }]}>
              {c.value}
            </Text>
            <Text numberOfLines={1} style={[styles.label, { color: tokens.textSecondary }]}>
              {c.label}
            </Text>
          </DashboardCard>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48.1%',
    padding: 14,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  val: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});