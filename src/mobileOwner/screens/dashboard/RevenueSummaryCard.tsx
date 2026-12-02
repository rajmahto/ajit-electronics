import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowUpRight, Banknote, Smartphone, TrendingUp } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  todaySalesPaise: number;
  todayBillsCount: number;
  cashSalesPaise: number;
  upiSalesPaise: number;
  salesGrowthPercent?: number | null;
}

export const RevenueSummaryCard: React.FC<Props> = ({
  tokens,
  todaySalesPaise,
  todayBillsCount,
  cashSalesPaise,
  upiSalesPaise,
  salesGrowthPercent,
}) => {
  const { t } = useLanguage();

  return (
    <DashboardCard tokens={tokens} style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.labelGroup}>
          <Text style={[styles.eyebrow, { color: tokens.textSecondary }]}>
            {t("Today's Revenue", 'आज की कुल बिक्री')}
          </Text>
          <Text style={[styles.mainAmount, { color: tokens.textPrimary }]}>
            {formatRupees(todaySalesPaise, true)}
          </Text>
        </View>

        {typeof salesGrowthPercent === 'number' && (
          <View style={[styles.growthBadge, { backgroundColor: salesGrowthPercent >= 0 ? 'rgba(5, 150, 105, 0.12)' : 'rgba(220, 38, 38, 0.12)' }]}>
            <TrendingUp size={12} color={salesGrowthPercent >= 0 ? '#059669' : '#DC2626'} />
            <Text style={[styles.growthText, { color: salesGrowthPercent >= 0 ? '#059669' : '#DC2626' }]}>
              {salesGrowthPercent >= 0 ? '+' : ''}{salesGrowthPercent}%
            </Text>
          </View>
        )}
      </View>

      <Text style={[styles.billCountSub, { color: tokens.textMuted }]}>
        {todayBillsCount} {t('invoices generated today', 'बिल आज बनाए गए')}
      </Text>

      <View style={[styles.splitDivider, { backgroundColor: tokens.cardBorder }]} />

      <View style={styles.channelRow}>
        <View style={[styles.channelBox, { backgroundColor: tokens.subtleBg }]}>
          <View style={styles.channelHeader}>
            <Smartphone size={14} color={tokens.accent} />
            <Text style={[styles.channelTitle, { color: tokens.textSecondary }]}>UPI</Text>
          </View>
          <Text style={[styles.channelVal, { color: tokens.textPrimary }]}>
            {formatRupees(upiSalesPaise, true)}
          </Text>
        </View>

        <View style={[styles.channelBox, { backgroundColor: tokens.subtleBg }]}>
          <View style={styles.channelHeader}>
            <Banknote size={14} color="#059669" />
            <Text style={[styles.channelTitle, { color: tokens.textSecondary }]}>
              {t('Cash', 'कैश')}
            </Text>
          </View>
          <Text style={[styles.channelVal, { color: tokens.textPrimary }]}>
            {formatRupees(cashSalesPaise, true)}
          </Text>
        </View>
      </View>
    </DashboardCard>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  labelGroup: {
    gap: 2,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  mainAmount: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  growthText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  billCountSub: {
    fontSize: 12,
    fontWeight: '500',
  },
  splitDivider: {
    height: 1,
    marginVertical: 4,
  },
  channelRow: {
    flexDirection: 'row',
    gap: 10,
  },
  channelBox: {
    flex: 1,
    padding: 10,
    borderRadius: 14,
    gap: 4,
  },
  channelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  channelTitle: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  channelVal: {
    fontSize: 14,
    fontWeight: '800',
  },
});