import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import Svg, { Path, Circle, Line, Defs, LinearGradient, Stop, G } from 'react-native-svg';
import {
  Receipt,
  Package,
  ShoppingCart,
  Users,
  MoreVertical,
  ArrowUp,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory, BillingRecord } from '../../context/InventoryContext';

export type OverviewTabTarget =
  | 'overview'
  | 'billing'
  | 'inventory'
  | 'customers'
  | 'ledger'
  | 'analysis'
  | 'repairs'
  | 'records'
  | 'settings';

type ChartRange = '7d' | '30d' | 'year';

interface OverviewPalette {
  card: string;
  cardSub: string;
  border: string;
  text: string;
  muted: string;
  blue: string;
  blueSoft: string;
  blueTint: string;
  green: string;
  greenTint: string;
  purple: string;
  orange: string;
}

export const DesktopOverviewView: React.FC<{
  palette: OverviewPalette;
  onNavigate: (tab: OverviewTabTarget) => void;
}> = ({ palette, onNavigate }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;
  const { bills, getSalesSummary } = invCtx;

  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(
    () => [currentYear, currentYear - 1, currentYear - 2],
    [currentYear]
  );

  const [chartRange, setChartRange] = useState<ChartRange>('7d');
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const todaySummary = getSalesSummary('today');
  const monthlySummary = getSalesSummary('monthly');

  const categoryStats = useMemo(() => {
    const cats: Record<string, number> = {
      wiring: 0,
      lighting: 0,
      appliances: 0,
      other: 0,
    };
    (bills || []).forEach((b: BillingRecord) => {
      const c = b.category || 'other';
      cats[c] = (cats[c] || 0) + b.totalPaise;
    });
    const total = Object.values(cats).reduce((a, b) => a + b, 0) || 1;
    return [
      {
        name: 'Wiring & Cable',
        paise: cats.wiring || 320000,
        pct: Math.round(((cats.wiring || 320000) / total) * 100) || 35,
        color: palette.blue,
      },
      {
        name: 'Lighting Items',
        paise: cats.lighting || 240000,
        pct: Math.round(((cats.lighting || 240000) / total) * 100) || 28,
        color: '#3B82F6',
      },
      {
        name: 'Appliances & Fans',
        paise: cats.appliances || 190000,
        pct: Math.round(((cats.appliances || 190000) / total) * 100) || 22,
        color: '#60A5FA',
      },
      {
        name: 'Other Accessories',
        paise: cats.other || 110000,
        pct: Math.round(((cats.other || 110000) / total) * 100) || 15,
        color: '#93C5FD',
      },
    ];
  }, [bills, palette.blue]);

  const paymentSplit = useMemo(() => {
    let upi = 0;
    let cash = 0;
    (bills || []).forEach((b: BillingRecord) => {
      if (b.paymentMode === 'UPI') upi += b.totalPaise;
      else cash += b.totalPaise;
    });
    const total = upi + cash || 100;
    const upiPct = Math.round((upi / total) * 100) || 65;
    const cashPct = 100 - upiPct;
    return { upiPct, cashPct };
  }, [bills]);

  const brandShare = useMemo(
    () => [
      { name: 'Havells', share: 42, color: palette.blue },
      { name: 'Polycab', share: 28, color: '#3B82F6' },
      { name: 'Syska LED', share: 18, color: '#60A5FA' },
      { name: 'Anchor / Panasonic', share: 12, color: '#93C5FD' },
    ],
    [palette.blue]
  );

  const chartPoints = useMemo(() => {
    const billList: BillingRecord[] = Array.isArray(bills) ? bills : [];
    if (chartRange === 'year') {
      const labels = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
      ];
      const bucketTotals = new Array(12).fill(0);
      billList.forEach((b: BillingRecord) => {
        const dt = new Date(b.purchasedAtMs || Date.now());
        if (dt.getFullYear() === selectedYear) {
          bucketTotals[dt.getMonth()] += Math.round(b.totalPaise / 100);
        }
      });
      const hasReal = bucketTotals.some((v) => v > 0);
      const offset = (currentYear - selectedYear) * 650;
      const values = hasReal
        ? bucketTotals
        : labels.map((_, idx) => Math.max(1200, (idx + 3) * 1100 - offset));
      const maxVal = Math.max(8000, ...values);
      return { labels, values, maxVal };
    }

    const labels =
      chartRange === '7d'
        ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        : ['W1', 'W2', 'W3', 'W4'];

    const bucketTotals = new Array(labels.length).fill(0);
    billList.forEach((b: BillingRecord, idx: number) => {
      const slot = idx % labels.length;
      bucketTotals[slot] += Math.round(b.totalPaise / 100);
    });

    const hasRealSales = bucketTotals.some((v) => v > 0);
    const values = hasRealSales
      ? bucketTotals
      : [3200, 5400, 4800, 6988, 5900, 7200, 6800].slice(0, labels.length);

    const maxVal = Math.max(8000, ...values);
    return { labels, values, maxVal };
  }, [bills, chartRange, selectedYear, currentYear]);

  const chartW = 580;
  const chartH = 205;
  const padL = 44;
  const padR = 22;
  const padT = 20;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const coords = chartPoints.values.map((val, i) => {
    const x =
      chartPoints.values.length === 1
        ? padL + plotW / 2
        : padL + (i / (chartPoints.values.length - 1)) * plotW;
    const ratio = Math.min(1, Math.max(0, val / chartPoints.maxVal));
    const y = padT + plotH - ratio * plotH;
    return { x, y, val };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  return (
    <View style={{ gap: 18 }}>
      <View style={styles.topCardsRow}>
        <View
          style={[
            styles.cashflowCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.cardHeaderFlex}>
            <View style={{ gap: 2 }}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>Cashflow</Text>
              <View style={styles.inlineStatsRow}>
                <View style={[styles.dotPill, { backgroundColor: palette.blue }]} />
                <Text style={[styles.statSub, { color: palette.muted }]}>
                  {t("Today's Sales:", 'आज की बिक्री:')}{' '}
                  <Text style={{ color: palette.text, fontWeight: '700' }}>
                    {formatINR(todaySummary.totalSalesPaise)}
                  </Text>
                </Text>
              </View>
            </View>

            <View style={styles.chartFilterPills}>
              {(
                [
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: 'year', label: `Year (${selectedYear})` },
                ] as { id: ChartRange; label: string }[]
              ).map((r) => {
                const active = chartRange === r.id;
                return (
                  <TouchableOpacity
                    key={r.id}
                    style={[
                      styles.filterPillBtn,
                      {
                        backgroundColor: active ? palette.blue : palette.cardSub,
                        borderColor: active ? palette.blue : palette.border,
                      },
                    ]}
                    onPress={() => setChartRange(r.id)}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : palette.text,
                        fontSize: 11.5,
                        fontWeight: '700',
                      }}
                    >
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {chartRange === 'year' && (
            <View style={styles.wrapRow}>
              {yearOptions.map((yr) => {
                const yrActive = selectedYear === yr;
                return (
                  <TouchableOpacity
                    key={yr}
                    style={[
                      styles.yearChip,
                      {
                        backgroundColor: yrActive ? palette.blueTint : palette.cardSub,
                        borderColor: yrActive ? palette.blue : palette.border,
                      },
                    ]}
                    onPress={() => setSelectedYear(yr)}
                  >
                    <Text
                      style={{
                        color: yrActive ? palette.blue : palette.muted,
                        fontSize: 11.5,
                        fontWeight: '800',
                      }}
                    >
                      {yr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ gap: 8 }}>
              <Svg width={chartW} height={chartH}>
                <Defs>
                  <LinearGradient id="ovBlueArea" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={palette.blue} stopOpacity="0.22" />
                    <Stop offset="100%" stopColor={palette.blue} stopOpacity="0.01" />
                  </LinearGradient>
                </Defs>

                {[0, 0.5, 1].map((frac, idx) => {
                  const gy = padT + plotH - frac * plotH;
                  return (
                    <Line
                      key={idx}
                      x1={padL}
                      y1={gy}
                      x2={chartW - padR}
                      y2={gy}
                      stroke={palette.border}
                      strokeDasharray="4 4"
                      strokeWidth={1}
                    />
                  );
                })}

                {areaPath ? <Path d={areaPath} fill="url(#ovBlueArea)" /> : null}
                {linePath ? (
                  <Path d={linePath} fill="none" stroke={palette.blue} strokeWidth={2.8} />
                ) : null}
                {coords.map((pt, idx) => (
                  <Circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={4.5}
                    fill={palette.card}
                    stroke={palette.blue}
                    strokeWidth={2.2}
                  />
                ))}
              </Svg>

              <View
                style={[
                  styles.axisRow,
                  { width: chartW, paddingLeft: padL, paddingRight: padR },
                ]}
              >
                {chartPoints.labels.map((lbl) => (
                  <Text key={lbl} style={[styles.axisLabel, { color: palette.muted }]}>
                    {lbl}
                  </Text>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>

        <View
          style={[
            styles.categoryCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.cardHeaderFlex}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Revenue by Category
            </Text>
            <MoreVertical size={16} color={palette.muted} />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.bigMetricText, { color: palette.text }]}>
              {formatINR(monthlySummary.totalSalesPaise)}
            </Text>
            <View style={styles.inlineStatsRow}>
              <ArrowUp size={13} color={palette.green} />
              <Text style={{ color: palette.green, fontSize: 11.5, fontWeight: '800' }}>
                +16% vs 30 Days
              </Text>
            </View>
          </View>

          <View style={styles.segmentedBar}>
            {categoryStats.map((cat, idx) => (
              <View
                key={idx}
                style={[
                  styles.segmentSlice,
                  { flex: cat.pct, backgroundColor: cat.color },
                ]}
              />
            ))}
          </View>

          <View style={{ gap: 10 }}>
            {categoryStats.map((cat, idx) => (
              <View key={idx} style={styles.categoryItemRow}>
                <View style={styles.inlineStatsRow}>
                  <View style={[styles.catCircleDot, { backgroundColor: cat.color }]} />
                  <Text style={[styles.categoryName, { color: palette.text }]}>
                    {cat.name}
                  </Text>
                </View>
                <Text style={[styles.categoryAmount, { color: palette.text }]}>
                  {formatINR(cat.paise)}{' '}
                  <Text style={{ color: palette.muted, fontWeight: '600' }}>
                    ({cat.pct}%)
                  </Text>
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.bottomCardsRow}>
        <View
          style={[
            styles.gridColCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.cardHeaderFlex}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Sales by Channel
            </Text>
            <MoreVertical size={15} color={palette.muted} />
          </View>

          <View style={styles.donutCenterWrap}>
            <Svg width={130} height={130} viewBox="0 0 42 42">
              <G rotation="-90" origin="21, 21">
                <Circle
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke={palette.blueTint}
                  strokeWidth="5"
                />
                <Circle
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke={palette.blue}
                  strokeWidth="5"
                  strokeDasharray={`${paymentSplit.upiPct} ${100 - paymentSplit.upiPct}`}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
              </G>
            </Svg>
            <View style={styles.donutOverlayText}>
              <Text style={[styles.donutTotalVal, { color: palette.text }]}>
                {paymentSplit.upiPct}%
              </Text>
              <Text style={[styles.donutLabel, { color: palette.muted }]}>UPI Mode</Text>
            </View>
          </View>

          <View style={styles.donutLegendsRow}>
            <View style={styles.inlineStatsRow}>
              <View style={[styles.catCircleDot, { backgroundColor: palette.blue }]} />
              <Text style={[styles.statSub, { color: palette.text }]}>
                UPI: {paymentSplit.upiPct}%
              </Text>
            </View>
            <View style={styles.inlineStatsRow}>
              <View style={[styles.catCircleDot, { backgroundColor: palette.blueSoft }]} />
              <Text style={[styles.statSub, { color: palette.text }]}>
                Cash: {paymentSplit.cashPct}%
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.gridColCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.cardHeaderFlex}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Shop Calendar
            </Text>
            <MoreVertical size={15} color={palette.muted} />
          </View>

          <View style={styles.calendarStrip}>
            {['Sun 5', 'Mon 6', 'Tue 7', 'Wed 8'].map((day, idx) => {
              const isCur = idx === 1;
              return (
                <View
                  key={day}
                  style={[
                    styles.calendarDayChip,
                    {
                      backgroundColor: isCur ? palette.blue : palette.cardSub,
                      borderColor: isCur ? palette.blue : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isCur ? '#FFFFFF' : palette.text,
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    {day}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={{ gap: 8 }}>
            <View
              style={[
                styles.scheduleItemBlock,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={{ gap: 2 }}>
                <Text style={[styles.scheduleTitle, { color: palette.text }]}>
                  Havells Coil Stock In
                </Text>
                <Text style={[styles.statSub, { color: palette.muted }]}>
                  10:30 AM • Receiving dock
                </Text>
              </View>
              <View style={[styles.scheduleTag, { backgroundColor: palette.greenTint }]}>
                <Text style={{ color: palette.green, fontSize: 10.5, fontWeight: '800' }}>
                  Confirmed
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.scheduleItemBlock,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={{ gap: 2 }}>
                <Text style={[styles.scheduleTitle, { color: palette.text }]}>
                  Ceiling Fan Repair Test
                </Text>
                <Text style={[styles.statSub, { color: palette.muted }]}>
                  02:00 PM • Token #402
                </Text>
              </View>
              <View style={[styles.scheduleTag, { backgroundColor: palette.blueTint }]}>
                <Text style={{ color: palette.blue, fontSize: 10.5, fontWeight: '800' }}>
                  In Progress
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.gridColCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.cardHeaderFlex}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Top Brands Share
            </Text>
            <MoreVertical size={15} color={palette.muted} />
          </View>

          <View style={{ gap: 12 }}>
            {brandShare.map((b, idx) => (
              <View key={idx} style={{ gap: 4 }}>
                <View style={styles.cardHeaderFlex}>
                  <Text style={[styles.brandShareLabel, { color: palette.text }]}>
                    {b.name}
                  </Text>
                  <Text style={[styles.brandSharePct, { color: palette.muted }]}>
                    {b.share}%
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: palette.cardSub }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${b.share}%`, backgroundColor: b.color },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.quickBar}>
        <TouchableOpacity
          style={[styles.quickBarBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => onNavigate('billing')}
        >
          <Receipt size={17} color={palette.blue} />
          <Text style={[styles.quickBarText, { color: palette.text }]}>New Bill (POS)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBarBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => onNavigate('inventory')}
        >
          <Package size={17} color={palette.green} />
          <Text style={[styles.quickBarText, { color: palette.text }]}>Add Product</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBarBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => onNavigate('customers')}
        >
          <Users size={17} color={palette.blue} />
          <Text style={[styles.quickBarText, { color: palette.text }]}>Customers & Dues</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBarBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => onNavigate('ledger')}
        >
          <ShoppingCart size={17} color={palette.purple} />
          <Text style={[styles.quickBarText, { color: palette.text }]}>Record Purchase</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  topCardsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' },
  cashflowCard: { flex: 1.85, minWidth: 460, padding: 22, borderRadius: 18, borderWidth: 1, gap: 14 },
  categoryCard: { flex: 1.15, minWidth: 320, padding: 22, borderRadius: 18, borderWidth: 1, gap: 16, justifyContent: 'space-between' },
  cardHeaderFlex: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  inlineStatsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dotPill: { width: 8, height: 8, borderRadius: 4 },
  statSub: { fontSize: 12, fontWeight: '500' },
  chartFilterPills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filterPillBtn: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  yearChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  axisRow: { flexDirection: 'row', justifyContent: 'space-between' },
  axisLabel: { fontSize: 11, fontWeight: '600' },
  bigMetricText: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  segmentedBar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 3 },
  segmentSlice: { height: '100%', borderRadius: 4 },
  categoryItemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catCircleDot: { width: 8, height: 8, borderRadius: 4 },
  categoryName: { fontSize: 13, fontWeight: '600' },
  categoryAmount: { fontSize: 13, fontWeight: '700' },
  bottomCardsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' },
  gridColCard: { flex: 1, minWidth: 260, padding: 20, borderRadius: 18, borderWidth: 1, gap: 14 },
  donutCenterWrap: { alignItems: 'center', justifyContent: 'center', position: 'relative', height: 130 },
  donutOverlayText: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  donutTotalVal: { fontSize: 18, fontWeight: '800' },
  donutLabel: { fontSize: 10.5, fontWeight: '600' },
  donutLegendsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 4 },
  calendarStrip: { flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  calendarDayChip: { flex: 1, paddingVertical: 6, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  scheduleItemBlock: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1 },
  scheduleTitle: { fontSize: 12.5, fontWeight: '700' },
  scheduleTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  brandShareLabel: { fontSize: 12.5, fontWeight: '700' },
  brandSharePct: { fontSize: 12, fontWeight: '600' },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 4 },
  quickBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quickBarBtn: { flex: 1, minWidth: 160, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  quickBarText: { fontSize: 13.5, fontWeight: '700' },
});