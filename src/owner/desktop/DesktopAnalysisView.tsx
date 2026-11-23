import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { ChartNoAxesCombined, Package } from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory, SummaryPeriod } from '../../context/InventoryContext';
import {
  SaasPalette,
  SaasCard,
  SaasPill,
  SaasButton,
  SaasField,
} from '../../components/SaasPrimitives';

export const DesktopAnalysisView: React.FC<{ palette: SaasPalette }> = ({
  palette,
}) => {
  const { t } = useLanguage();
  const { getSalesSummary, getProductSalesBreakdown } = useInventory();

  const [period, setPeriod] = useState<SummaryPeriod>('today');

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const todaySummary = getSalesSummary('today');
  const weeklySummary = getSalesSummary('weekly');
  const monthlySummary = getSalesSummary('monthly');
  const yearlySummary = getSalesSummary('yearly');
  const activeSummary = getSalesSummary(period);
  const breakdown = getProductSalesBreakdown(period);

  const periods: { id: SummaryPeriod; en: string; hi: string }[] = [
    { id: 'today', en: 'Today', hi: 'आज' },
    { id: 'weekly', en: 'Weekly', hi: 'साप्ताहिक' },
    { id: 'monthly', en: 'Monthly', hi: 'मासिक' },
    { id: 'yearly', en: 'Yearly', hi: 'वार्षिक' },
  ];

  const isLoss = activeSummary.netProfitLossPaise < 0;

  return (
    <View style={styles.container}>
      {/* Period Selector Pills */}
      <View style={styles.periodRow}>
        {periods.map((p) => {
          const active = period === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.periodChip,
                {
                  backgroundColor: active ? palette.blue : palette.card,
                  borderColor: active ? palette.blue : palette.border,
                },
              ]}
              onPress={() => setPeriod(p.id)}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.text,
                  fontSize: 12.5,
                  fontWeight: '700',
                }}
              >
                {t(p.en, p.hi)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Quick Snapshot Across Timeframes */}
      <View style={styles.kpiRow}>
        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Today Sale', 'आज की बिक्री')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.blue }]}>
            {formatINR(todaySummary.totalSalesPaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Weekly Sale', 'साप्ताहिक बिक्री')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {formatINR(weeklySummary.totalSalesPaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Monthly Sale', 'मासिक बिक्री')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.success }]}>
            {formatINR(monthlySummary.totalSalesPaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Yearly Sale', 'वार्षिक बिक्री')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {formatINR(yearlySummary.totalSalesPaise)}
          </Text>
        </SaasCard>
      </View>

      {/* Active Period Financial Summary */}
      <View style={styles.kpiRow}>
        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Period Revenue', 'अवधि बिक्री')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.blue }]}>
            {formatINR(activeSummary.totalSalesPaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Expenses', 'खर्च')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.warning }]}>
            {formatINR(activeSummary.totalExpensePaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {isLoss
              ? t('Net Loss', 'शुद्ध नुकसान')
              : t('Net Profit', 'शुद्ध मुनाफा')}
          </Text>
          <Text
            style={[
              styles.kpiVal,
              { color: isLoss ? palette.error : palette.success },
            ]}
          >
            {formatINR(Math.abs(activeSummary.netProfitLossPaise))}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Sold Units', 'बिके नग')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {activeSummary.totalSoldUnits}
          </Text>
        </SaasCard>
      </View>

      {/* Product Sales & Earnings Breakdown Cards */}
      <SaasCard palette={palette}>
        <View style={styles.headerLine}>
          <ChartNoAxesCombined size={18} color={palette.blue} />
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {t('Product Sales & Earnings', 'प्रोडक्ट बिक्री व कमाई')}
          </Text>
        </View>

        {breakdown.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Package size={20} color={palette.muted} />
            <Text style={[styles.metaSmall, { color: palette.muted }]}>
              {t(
                'No product sales recorded in this period yet.',
                'इस अवधि में अभी कोई सामान बिक्री दर्ज नहीं है।'
              )}
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cardsScroll}
          >
            {breakdown.map((prod) => (
              <View
                key={prod.productId}
                style={[
                  styles.prodBox,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <View style={styles.prodTop}>
                  <Image
                    source={{ uri: prod.imageUri }}
                    style={styles.prodThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={{
                        color: palette.blue,
                        fontSize: 11,
                        fontWeight: '800',
                      }}
                    >
                      {prod.brand}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.prodName, { color: palette.text }]}
                    >
                      {prod.productName}
                    </Text>
                    <SaasPill
                      label={`${t('Stock:', 'स्टॉक:')} ${prod.currentStock}`}
                      tone={
                        prod.currentStock === 0
                          ? 'red'
                          : prod.currentStock <= 5
                          ? 'orange'
                          : 'green'
                      }
                      palette={palette}
                    />
                  </View>
                </View>

                <View style={styles.prodBottom}>
                  <View>
                    <Text style={[styles.metaSmall, { color: palette.muted }]}>
                      {t('Sold', 'बिका')}
                    </Text>
                    <Text style={[styles.statNum, { color: palette.text }]}>
                      {prod.soldQty}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.metaSmall, { color: palette.muted }]}>
                      {t('Earned', 'बने पैसे')}
                    </Text>
                    <Text style={[styles.statNum, { color: palette.success }]}>
                      {formatINR(prod.earnedPaise)}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </SaasCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  periodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  periodChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    minWidth: 190,
    padding: 16,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  headerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  metaSmall: {
    fontSize: 12,
  },
  emptyBox: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardsScroll: {
    gap: 12,
    paddingVertical: 4,
  },
  prodBox: {
    width: 280,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  prodTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prodThumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#0F172A',
  },
  prodName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  prodBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  statNum: {
    fontSize: 16,
    fontWeight: '800',
  },
});