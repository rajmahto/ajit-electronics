import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IndianRupee, Layers, Package, TrendingUp } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  totalRevenuePaise: number;
  grossProfitPaise: number;
  totalBills: number;
  itemsSold: number;
}

export const KpiGridSection: React.FC<Props> = ({
  tokens,
  totalRevenuePaise,
  grossProfitPaise,
  totalBills,
  itemsSold,
}) => {
  const { t } = useLanguage();

  const cards = [
    {
      label: t('Total Revenue', 'कुल बिक्री'),
      val: formatRupees(totalRevenuePaise, true),
      Icon: IndianRupee,
      color: tokens.accent,
      badge: t('All time', 'कुल'),
    },
    {
      label: t('Gross Profit', 'सकल लाभ'),
      val: formatRupees(grossProfitPaise, true),
      Icon: TrendingUp,
      color: '#059669',
      badge: t('Margin', 'मार्जिन'),
    },
    {
      label: t('Total Bills', 'कुल बिल'),
      val: String(totalBills),
      Icon: Layers,
      color: '#D97706',
      badge: t('Invoices', 'रसीदें'),
    },
    {
      label: t('Items Sold', 'बिके सामान'),
      val: String(itemsSold),
      Icon: Package,
      color: '#7C3AED',
      badge: t('Units', 'यूनिट्स'),
    },
  ];

  return (
    <View style={styles.grid}>
      {cards.map((c, i) => {
        const IconComponent = c.Icon;
        return (
          <DashboardCard key={i} tokens={tokens} style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <View style={[styles.iconWrap, { backgroundColor: tokens.subtleBg }]}>
                <IconComponent size={16} color={c.color} />
              </View>
              <Text style={[styles.badge, { color: tokens.textMuted }]}>{c.badge}</Text>
            </View>

            <Text numberOfLines={1} style={[styles.kpiVal, { color: tokens.textPrimary }]}>
              {c.val}
            </Text>
            <Text numberOfLines={1} style={[styles.kpiLabel, { color: tokens.textSecondary }]}>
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
  kpiCard: {
    width: '48.1%',
    padding: 14,
    gap: 6,
  },
  kpiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  kpiLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});