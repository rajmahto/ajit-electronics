import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowLeft, Banknote, Smartphone, TrendingUp } from 'lucide-react-native';
import { useInventory, SummaryPeriod } from '../../../context/InventoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  onBack: () => void;
}

export const AnalyticsModuleScreen: React.FC<Props> = ({ tokens, onBack }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;

  const getSalesSummary = invCtx?.getSalesSummary;
  const getProductSalesBreakdown = invCtx?.getProductSalesBreakdown;
  const bills: any[] = Array.isArray(invCtx?.bills) ? invCtx.bills : [];

  const [period, setPeriod] = useState<SummaryPeriod>('monthly');

  const summary = useMemo(() => {
    if (typeof getSalesSummary === 'function') {
      return getSalesSummary(period);
    }
    return {
      totalSalesPaise: 0,
      totalPurchasePaise: 0,
      totalExpensePaise: 0,
      netProfitLossPaise: 0,
      totalSoldUnits: 0,
      billCount: 0,
    };
  }, [getSalesSummary, period]);

  const topProducts = useMemo(() => {
    if (typeof getProductSalesBreakdown === 'function') {
      return getProductSalesBreakdown(period).slice(0, 5);
    }
    return [];
  }, [getProductSalesBreakdown, period]);

  const paymentBreakdown = useMemo(() => {
    let upi = 0;
    let cash = 0;
    for (const b of bills) {
      const mode = String(b.paymentMode || 'Cash').toUpperCase();
      const amt = Number(b.totalPaise || 0);
      if (mode === 'UPI') upi += amt;
      else cash += amt;
    }
    const total = upi + cash || 1;
    return {
      upi,
      cash,
      upiPercent: Math.round((upi / total) * 100),
      cashPercent: Math.round((cash / total) * 100),
    };
  }, [bills]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Financial Reports & P&L', 'वित्तीय रिपोर्ट व लाभ-हानि')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {t('Real-time operational audit', 'दुकान का वास्तविक ऑडिट')}
          </Text>
        </View>
      </View>

      {/* Period Selector Tabs */}
      <View style={styles.periodRow}>
        {(['today', 'weekly', 'monthly', 'yearly', 'all'] as SummaryPeriod[]).map((p) => {
          const active = period === p;
          return (
            <TouchableOpacity
              key={p}
              onPress={() => setPeriod(p)}
              style={[
                styles.periodChip,
                {
                  backgroundColor: active ? tokens.accent : tokens.subtleBg,
                },
              ]}
            >
              <Text style={[styles.periodText, { color: active ? '#FFFFFF' : tokens.textSecondary }]}>
                {p === 'today'
                  ? t('Today', 'आज')
                  : p === 'weekly'
                    ? t('7 Days', '7 दिन')
                    : p === 'monthly'
                      ? t('Month', 'माह')
                      : p === 'yearly'
                        ? t('Year', 'वर्ष')
                        : t('All', 'सभी')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Core Metric Cards */}
        <View style={styles.grid2}>
          <DashboardCard tokens={tokens} style={styles.mCard}>
            <Text style={[styles.mLabel, { color: tokens.textMuted }]}>{t('Revenue / Sales', 'कुल बिक्री (राजस्व)')}</Text>
            <Text style={[styles.mVal, { color: tokens.accent }]}>{formatRupees(summary.totalSalesPaise, true)}</Text>
            <Text style={[styles.mSub, { color: tokens.textSecondary }]}>{summary.billCount} {t('bills', 'बिल')}</Text>
          </DashboardCard>

          <DashboardCard tokens={tokens} style={styles.mCard}>
            <Text style={[styles.mLabel, { color: tokens.textMuted }]}>{t('Gross Margin', 'सकल लाभ')}</Text>
            <Text style={[styles.mVal, { color: summary.netProfitLossPaise >= 0 ? '#059669' : '#DC2626' }]}>
              {formatRupees(summary.netProfitLossPaise, true)}
            </Text>
            <Text style={[styles.mSub, { color: tokens.textSecondary }]}>{summary.totalSoldUnits} {t('units sold', 'यूनिट बिकीं')}</Text>
          </DashboardCard>
        </View>

        {/* Expenses & Purchases */}
        <DashboardCard tokens={tokens} style={styles.breakdownCard}>
          <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>{t('Cost & Expense Breakdown', 'लागत व खर्च विवरण')}</Text>

          <View style={styles.kvLine}>
            <Text style={[styles.k, { color: tokens.textSecondary }]}>{t('Stock Purchases Inward', 'माल खरीद आवक')}</Text>
            <Text style={[styles.v, { color: tokens.textPrimary }]}>{formatRupees(summary.totalPurchasePaise, true)}</Text>
          </View>

          <View style={styles.kvLine}>
            <Text style={[styles.k, { color: tokens.textSecondary }]}>{t('Operational Expenses', 'दुकान खर्च')}</Text>
            <Text style={[styles.v, { color: tokens.textPrimary }]}>{formatRupees(summary.totalExpensePaise, true)}</Text>
          </View>
        </DashboardCard>

        {/* Payment Methods Ratio (Cash vs UPI) */}
        <DashboardCard tokens={tokens} style={styles.breakdownCard}>
          <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>{t('Payment Methods Ratio', 'भुगतान माध्यम अनुपात')}</Text>

          <View style={styles.payProgress}>
            <View style={[styles.barUPI, { flex: paymentBreakdown.upiPercent, backgroundColor: tokens.accent }]} />
            <View style={[styles.barCash, { flex: paymentBreakdown.cashPercent, backgroundColor: '#059669' }]} />
          </View>

          <View style={styles.payMetaRow}>
            <View style={styles.modeIndicator}>
              <Smartphone size={13} color={tokens.accent} />
              <Text style={[styles.indText, { color: tokens.textPrimary }]}>
                UPI: {paymentBreakdown.upiPercent}% ({formatRupees(paymentBreakdown.upi, true)})
              </Text>
            </View>

            <View style={styles.modeIndicator}>
              <Banknote size={13} color="#059669" />
              <Text style={[styles.indText, { color: tokens.textPrimary }]}>
                Cash: {paymentBreakdown.cashPercent}% ({formatRupees(paymentBreakdown.cash, true)})
              </Text>
            </View>
          </View>
        </DashboardCard>

        {/* Top Performing Products */}
        <DashboardCard tokens={tokens} style={styles.breakdownCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <TrendingUp size={16} color={tokens.accent} />
            <Text style={[styles.secTitle, { color: tokens.textPrimary, marginBottom: 0 }]}>
              {t('Top Performing Products', 'शीर्ष बिकने वाले सामान')}
            </Text>
          </View>

          {topProducts.map((p: any, i: number) => (
            <View key={p.productId || i} style={styles.topProdRow}>
              <Text style={[styles.topRank, { color: tokens.accent }]}>#{i + 1}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={1} style={[styles.topName, { color: tokens.textPrimary }]}>
                  {p.productName}
                </Text>
                <Text style={[styles.topSub, { color: tokens.textMuted }]}>
                  {p.brand || 'Generic'} • {p.soldQty} {t('sold', 'बिके')}
                </Text>
              </View>
              <Text style={[styles.topAmt, { color: tokens.textPrimary }]}>
                {formatRupees(p.earnedPaise, true)}
              </Text>
            </View>
          ))}
        </DashboardCard>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  periodRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 18, marginBottom: 10 },
  periodChip: { flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  periodText: { fontSize: 11.5, fontWeight: '700' },
  content: { paddingHorizontal: 18, paddingBottom: 130, gap: 12 },
  grid2: { flexDirection: 'row', gap: 10 },
  mCard: { flex: 1, padding: 14, gap: 4 },
  mLabel: { fontSize: 11.5, fontWeight: '600' },
  mVal: { fontSize: 18, fontWeight: '800' },
  mSub: { fontSize: 11 },
  breakdownCard: { padding: 14, gap: 10 },
  secTitle: { fontSize: 14, fontWeight: '800', marginBottom: 2 },
  kvLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  k: { fontSize: 12.5 },
  v: { fontSize: 13, fontWeight: '700' },
  payProgress: { height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row', marginVertical: 4 },
  barUPI: { height: '100%' },
  barCash: { height: '100%' },
  payMetaRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  modeIndicator: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  indText: { fontSize: 11.5, fontWeight: '600' },
  topProdRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  topRank: { fontSize: 13, fontWeight: '800', width: 22 },
  topName: { fontSize: 13, fontWeight: '700' },
  topSub: { fontSize: 11 },
  topAmt: { fontSize: 13, fontWeight: '800' },
});