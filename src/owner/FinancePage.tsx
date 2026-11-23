import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { TrendingUp, TrendingDown, ShieldAlert, Award } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useInventory, SummaryPeriod } from '../context/InventoryContext';

export const FinancePage: React.FC = () => {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const {
    sortedByTopSold,
    bills,
    getSalesSummary,
    isWarrantyExpired,
  } = useInventory();

  const [period, setPeriod] = useState<SummaryPeriod>('monthly');
  const summary = getSalesSummary(period);
  const expiredBills = bills.filter((b) => isWarrantyExpired(b));
  const isLoss = summary.netProfitLossPaise < 0;

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('Profit, Loss & Warranty Report', 'लाभ-हानि व वारंटी रिपोर्ट')}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {t(
            'Period summary, top-selling products & expired warranty list.',
            'अवधि के अनुसार हिसाब, सबसे ज़्यादा बिके सामान और एक्सपायर वारंटी।'
          )}
        </Text>
      </View>

      {/* Period Filter */}
      <View style={styles.periodRow}>
        {(
          [
            { id: 'today', en: 'Today', hi: 'आज' },
            { id: 'weekly', en: 'Weekly', hi: 'साप्ताहिक' },
            { id: 'monthly', en: 'Monthly', hi: 'मासिक' },
            { id: 'yearly', en: 'Yearly', hi: 'वार्षिक' },
          ] as { id: SummaryPeriod; en: string; hi: string }[]
        ).map((p) => {
          const active = period === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.periodBtn,
                { borderColor: colors.border },
                active && styles.activeBtn,
              ]}
              onPress={() => setPeriod(p.id)}
            >
              <Text
                style={[
                  styles.periodLabel,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
              >
                {t(p.en, p.hi)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Profit / Loss Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.plLeft}>
            {isLoss ? (
              <TrendingDown size={18} color="#DC2626" />
            ) : (
              <TrendingUp size={18} color="#2563EB" />
            )}
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {isLoss ? t('Net Loss', 'कुल नुकसान') : t('Net Profit', 'कुल मुनाफा')}
            </Text>
          </View>
          <Text
            style={[
              styles.bigAmount,
              { color: isLoss ? '#DC2626' : '#2563EB' },
            ]}
          >
            {formatINR(Math.abs(summary.netProfitLossPaise))}
          </Text>
        </View>

        <Text style={[styles.metaText, { color: colors.textMuted }]}>
          {t('Sales:', 'बिक्री:')} {formatINR(summary.totalSalesPaise)} • {t('Purchase:', 'खरीद:')} {formatINR(summary.totalPurchasePaise)} • {t('Bills:', 'बिल:')} {summary.billCount}
        </Text>
      </View>

      {/* Top Selling Products */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.plLeft}>
          <Award size={18} color="#2563EB" />
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('Top Selling Items', 'सबसे ज़्यादा बिकने वाले सामान')}
          </Text>
        </View>

        {sortedByTopSold.slice(0, 6).map((item, index) => (
          <View key={item.id} style={[styles.lineRow, { borderColor: colors.border }]}>
            <Text style={[styles.lineTitle, { color: colors.text }]}>
              #{index + 1} {item.name}
            </Text>
            <Text style={styles.soldBadge}>
              {item.soldQty} {t('sold', 'बिका')}
            </Text>
          </View>
        ))}
      </View>

      {/* Expired Warranties */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.plLeft}>
          <ShieldAlert size={18} color="#DC2626" />
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('Expired Warranties', 'एक्सपायर हो चुकी वारंटी')} ({expiredBills.length})
          </Text>
        </View>

        {expiredBills.length === 0 ? (
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {t('No expired warranties found.', 'कोई एक्सपायर वारंटी नहीं है।')}
          </Text>
        ) : (
          expiredBills.map((b) => (
            <View key={b.id} style={[styles.lineRow, { borderColor: '#DC2626' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lineTitle, { color: colors.text }]}>
                  {b.customerName} • {b.productName}
                </Text>
                <Text style={[styles.smallSub, { color: '#DC2626' }]}>
                  {t('Bought:', 'लिया:')} {b.purchasedDateLabel} • {t('Expired:', 'समाप्त:')} {b.warrantyExpiryLabel}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: { shadowColor: '#090D16', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.05, shadowRadius: 16 },
  android: { elevation: 2 },
  default: { boxShadow: '0px 8px 20px rgba(9, 13, 22, 0.05)' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 124,
    gap: 18,
  },
  header: { gap: 4 },
  title: { fontSize: 21, fontWeight: '800' },
  sub: { fontSize: 12.5 },
  periodRow: { flexDirection: 'row', gap: 8 },
  periodBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  activeBtn: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  periodLabel: { fontSize: 12, fontWeight: '700' },
  card: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
    ...cardShadow,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  plLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  bigAmount: { fontSize: 20, fontWeight: '800' },
  metaText: { fontSize: 12.5, fontWeight: '600' },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  lineTitle: { fontSize: 13.5, fontWeight: '700', flex: 1 },
  soldBadge: { fontSize: 12.5, fontWeight: '800', color: '#2563EB' },
  smallSub: { fontSize: 11.5, fontWeight: '700', marginTop: 2 },
});