import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import {
  TrendingUp,
  Package,
  IndianRupee,
  Wallet,
  ArrowUpRight,
  Plus,
  Users,
  ShoppingCart,
  ReceiptText,
  Smartphone,
  Banknote,
  Clock,
  AlertTriangle,
  Wrench,
  ShieldCheck,
  CalendarDays,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';

export interface OverviewPalette {
  bg: string;
  card: string;
  cardSub: string;
  border: string;
  text: string;
  muted: string;
  blue: string;
  blueTint: string;
  blueSoft: string;
  green: string;
  greenTint: string;
  orange: string;
  red: string;
  purple: string;
}

export type OverviewTabTarget =
  | 'overview'
  | 'billing'
  | 'inventory'
  | 'customers'
  | 'records'
  | 'analysis'
  | 'repairs';

type PeriodFilter = '7d' | '30d' | '12m' | 'custom';

const parseBillDate = (raw: any): Date | null => {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  const s = String(raw).trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (isoMatch) {
    const dt = new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const ts = Date.parse(s);
  if (Number.isNaN(ts)) return null;
  return new Date(ts);
};

const toDayKey = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatRupees = (rupees: number): string => {
  const safe = Number.isFinite(rupees) ? rupees : 0;
  return `₹${Math.round(safe).toLocaleString('en-IN')}`;
};

const toTitleCase = (raw: string): string => {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return 'General';
  return cleaned
    .split(/[\s_-]+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join(' ');
};

export const DesktopOverviewView: React.FC<{
  palette: OverviewPalette;
  onNavigate: (tab: OverviewTabTarget) => void;
}> = ({ palette, onNavigate }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const { items, bills, repairs, purchases } = invCtx || {};

  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const safeRepairs: any[] = Array.isArray(repairs) ? repairs : [];
  const safePurchases: any[] = Array.isArray(purchases) ? purchases : [];

  const [period, setPeriod] = useState<PeriodFilter>('30d');
  const [customFrom, setCustomFrom] = useState<string>('');
  const [customTo, setCustomTo] = useState<string>('');
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [channelHover, setChannelHover] = useState<'UPI' | 'CASH' | null>(null);
  const [chartPlotWidth, setChartPlotWidth] = useState<number>(640);

  const now = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDayKey(now), [now]);
  const currentMonthPrefix = useMemo(
    () => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
    [now]
  );
  const prevMonthPrefix = useMemo(() => {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  }, [now]);

  const costLookup = useMemo(() => {
    const byId: Record<string, number> = {};
    const byName: Record<string, number> = {};
    for (const it of safeItems) {
      const costRs = Number(it.costPricePaise || 0) / 100;
      if (it.id) byId[String(it.id)] = costRs;
      if (it.name) byName[String(it.name).toLowerCase()] = costRs;
    }
    return { byId, byName };
  }, [safeItems]);

  const getBillCostRupees = useCallback(
    (b: any): number => {
      const qty = Math.max(1, Number(b.qty || 1));
      if (typeof b.costPricePaise === 'number') {
        return (b.costPricePaise / 100) * qty;
      }
      if (b.productId && costLookup.byId[String(b.productId)] !== undefined) {
        return costLookup.byId[String(b.productId)] * qty;
      }
      const nameKey = String(b.productName || '').toLowerCase();
      if (nameKey && costLookup.byName[nameKey] !== undefined) {
        return costLookup.byName[nameKey] * qty;
      }
      return 0;
    },
    [costLookup]
  );

  const todayStats = useMemo(() => {
    let salesRs = 0;
    let count = 0;
    for (const b of safeBills) {
      const dt = parseBillDate(b.billDate || b.createdAt || b.date);
      if (dt && toDayKey(dt) === todayKey) {
        salesRs += Number(b.totalPaise || 0) / 100;
        count += 1;
      }
    }
    return { salesRs, count };
  }, [safeBills, todayKey]);

  const productStats = useMemo(() => {
    const totalCount = safeItems.length;
    const totalUnits = safeItems.reduce(
      (s, it) => s + Math.max(0, Number(it.currentStock || 0)),
      0
    );
    const lowStock = safeItems.filter(
      (it) => Number(it.currentStock || 0) <= 5
    ).length;
    return { totalCount, totalUnits, lowStock };
  }, [safeItems]);

  const monthlyStats = useMemo(() => {
    let thisMonthRev = 0;
    let thisMonthCost = 0;
    let lastMonthRev = 0;
    let allRev = 0;
    let allCost = 0;

    for (const b of safeBills) {
      const revRs = Number(b.totalPaise || 0) / 100;
      const costRs = getBillCostRupees(b);
      allRev += revRs;
      allCost += costRs;

      const dt = parseBillDate(b.billDate || b.createdAt || b.date);
      const key = dt ? toDayKey(dt).slice(0, 7) : '';
      if (key === currentMonthPrefix) {
        thisMonthRev += revRs;
        thisMonthCost += costRs;
      } else if (key === prevMonthPrefix) {
        lastMonthRev += revRs;
      }
    }

    const displayRevenue = thisMonthRev > 0 ? thisMonthRev : allRev;
    const displayProfit =
      thisMonthRev > 0 ? thisMonthRev - thisMonthCost : allRev - allCost;

    const growthPct =
      lastMonthRev > 0
        ? Math.round(((thisMonthRev - lastMonthRev) / lastMonthRev) * 100)
        : null;

    return {
      displayRevenue,
      displayProfit,
      isCurrentMonth: thisMonthRev > 0,
      growthPct,
    };
  }, [safeBills, currentMonthPrefix, prevMonthPrefix, getBillCostRupees]);

  const filteredPeriodBills = useMemo(() => {
    if (period === 'custom') {
      const fromDt = customFrom ? parseBillDate(customFrom) : null;
      const toDt = customTo ? parseBillDate(customTo) : null;
      return safeBills.filter((b) => {
        const dt = parseBillDate(b.billDate || b.createdAt || b.date);
        if (!dt) return !fromDt && !toDt;
        if (fromDt && dt < fromDt) return false;
        if (toDt) {
          const endOfDay = new Date(
            toDt.getFullYear(),
            toDt.getMonth(),
            toDt.getDate(),
            23,
            59,
            59
          );
          if (dt > endOfDay) return false;
        }
        return true;
      });
    }

    const daysBack = period === '7d' ? 7 : period === '30d' ? 30 : 365;
    const cutoff = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (daysBack - 1)
    );

    return safeBills.filter((b) => {
      const dt = parseBillDate(b.billDate || b.createdAt || b.date);
      if (!dt) return true;
      return dt >= cutoff;
    });
  }, [safeBills, period, customFrom, customTo, now]);

  const periodTotalSales = useMemo(
    () =>
      filteredPeriodBills.reduce((s, b) => s + Number(b.totalPaise || 0) / 100, 0),
    [filteredPeriodBills]
  );

  const cashflowSeries = useMemo(() => {
    if (filteredPeriodBills.length === 0) return [];

    if (period === '12m') {
      const buckets: { label: string; value: number; billsCount: number }[] = [];
      for (let i = 11; i >= 0; i--) {
        const mDt = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const prefix = `${mDt.getFullYear()}-${String(mDt.getMonth() + 1).padStart(2, '0')}`;
        const label = mDt.toLocaleDateString('en-IN', { month: 'short' });
        let value = 0;
        let billsCount = 0;
        for (const b of filteredPeriodBills) {
          const dt = parseBillDate(b.billDate || b.createdAt || b.date);
          if (dt && toDayKey(dt).slice(0, 7) === prefix) {
            value += Number(b.totalPaise || 0) / 100;
            billsCount += 1;
          }
        }
        buckets.push({ label, value, billsCount });
      }
      return buckets;
    }

    const pointCount = period === '7d' ? 7 : 8;
    const stepDays = period === '7d' ? 1 : 4;
    const buckets: {
      label: string;
      startKey: string;
      endKey: string;
      value: number;
      billsCount: number;
    }[] = [];

    for (let i = pointCount - 1; i >= 0; i--) {
      const endDt = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - i * stepDays
      );
      const startDt = new Date(
        endDt.getFullYear(),
        endDt.getMonth(),
        endDt.getDate() - (stepDays - 1)
      );
      const label = endDt.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      buckets.push({
        label,
        startKey: toDayKey(startDt),
        endKey: toDayKey(endDt),
        value: 0,
        billsCount: 0,
      });
    }

    for (const b of filteredPeriodBills) {
      const dt = parseBillDate(b.billDate || b.createdAt || b.date);
      const key = dt ? toDayKey(dt) : buckets[buckets.length - 1].endKey;
      const amt = Number(b.totalPaise || 0) / 100;

      let placed = false;
      for (const bk of buckets) {
        if (key >= bk.startKey && key <= bk.endKey) {
          bk.value += amt;
          bk.billsCount += 1;
          placed = true;
          break;
        }
      }
      if (!placed) {
        buckets[buckets.length - 1].value += amt;
        buckets[buckets.length - 1].billsCount += 1;
      }
    }

    return buckets.map(({ label, value, billsCount }) => ({
      label,
      value,
      billsCount,
    }));
  }, [filteredPeriodBills, period, now]);

  const yScale = useMemo(() => {
    const rawMax = Math.max(0, ...cashflowSeries.map((pt) => pt.value));
    if (rawMax <= 0) {
      return { max: 1000, mid: 500, min: 0 };
    }
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const niceMax = Math.max(
      magnitude,
      Math.ceil(rawMax / (magnitude / 2)) * (magnitude / 2)
    );
    return {
      max: niceMax,
      mid: niceMax / 2,
      min: 0,
    };
  }, [cashflowSeries]);

  const categoryRevenue = useMemo(() => {
    const productCatMap: Record<string, string> = {};
    for (const it of safeItems) {
      const catLabel = toTitleCase(
        it.customCategory || it.category || 'General'
      );
      if (it.id) productCatMap[String(it.id)] = catLabel;
      if (it.name) productCatMap[String(it.name).toLowerCase()] = catLabel;
    }

    const totals: Record<string, number> = {};
    let sumAll = 0;

    for (const b of filteredPeriodBills) {
      const revRs = Number(b.totalPaise || 0) / 100;
      const rawCat =
        b.category ||
        (b.productId && productCatMap[String(b.productId)]) ||
        (b.productName && productCatMap[String(b.productName).toLowerCase()]) ||
        'General';
      const cat = toTitleCase(rawCat);
      totals[cat] = (totals[cat] || 0) + revRs;
      sumAll += revRs;
    }

    const entries = Object.entries(totals)
      .filter(([, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({
        name,
        amount,
        sharePct: sumAll > 0 ? Math.round((amount / sumAll) * 100) : 0,
      }));

    return { entries, sumAll };
  }, [filteredPeriodBills, safeItems]);

  const channelSplit = useMemo(() => {
    let upiRs = 0;
    let cashRs = 0;

    for (const b of filteredPeriodBills) {
      const amt = Number(b.totalPaise || 0) / 100;
      const mode = String(b.paymentMode || '').toUpperCase();
      if (mode === 'CASH') {
        cashRs += amt;
      } else {
        upiRs += amt;
      }
    }

    const total = upiRs + cashRs;
    const upiPct = total > 0 ? Math.round((upiRs / total) * 100) : 0;
    const cashPct = total > 0 ? Math.max(0, 100 - upiPct) : 0;

    return { upiRs, cashRs, total, upiPct, cashPct };
  }, [filteredPeriodBills]);

  const todaysActivities = useMemo(() => {
    const rows: {
      id: string;
      priority: number;
      title: string;
      info: string;
      metric: string;
      status: string;
      statusColor: string;
      iconKind: 'due' | 'stock' | 'purchase' | 'repair' | 'warranty';
      targetTab: OverviewTabTarget;
    }[] = [];

    for (const b of safeBills) {
      const dueRs =
        (Number(b.totalPaise || 0) - Number(b.paidPaise || 0)) / 100;
      if (dueRs > 0) {
        rows.push({
          id: `due-${b.id}`,
          priority: 1,
          title: t('Pending Payment', 'बकाया भुगतान'),
          info: b.billNo || t('Invoice', 'बिल'),
          metric: formatRupees(dueRs),
          status: t('Due', 'बकाया'),
          statusColor: palette.red,
          iconKind: 'due',
          targetTab: 'customers',
        });
      }
    }

    for (const it of safeItems) {
      const stockVal = Number(it.currentStock || 0);
      if (stockVal <= 5) {
        rows.push({
          id: `stock-${it.id}`,
          priority: 2,
          title: it.name || t('Product', 'सामान'),
          info: toTitleCase(it.category || 'Inventory'),
          metric: `${stockVal} ${it.unit || ''}`.trim(),
          status: stockVal <= 0 ? t('Out', 'खत्म') : t('Low Stock', 'कम स्टॉक'),
          statusColor: stockVal <= 0 ? palette.red : palette.orange,
          iconKind: 'stock',
          targetTab: 'inventory',
        });
      }
    }

    for (const p of safePurchases) {
      const st = String(p.status || '').toLowerCase();
      if (st.includes('pending') || st.includes('ordered') || !p.received) {
        rows.push({
          id: `pur-${p.id}`,
          priority: 3,
          title: t('Purchase Receiving', 'खरीद आवक'),
          info: p.purchaseNo || t('Supplier order', 'सप्लायर ऑर्डर'),
          metric: formatRupees(Number(p.totalPaise || 0) / 100),
          status: p.status || t('Pending', 'बाकी'),
          statusColor: palette.blue,
          iconKind: 'purchase',
          targetTab: 'records',
        });
      }
    }

    for (const r of safeRepairs) {
      rows.push({
        id: `rep-${r.id}`,
        priority: 4,
        title: r.deviceName || r.productName || t('Repair Ticket', 'रिपेयर टिकट'),
        info: r.ticketNo || t('Service desk', 'सर्विस डेस्क'),
        metric: r.date || '',
        status: r.status || t('Active', 'चालू'),
        statusColor: '#0284C7',
        iconKind: 'repair',
        targetTab: 'repairs',
      });
    }

    for (const b of safeBills) {
      const wMonths = Number(b.warrantyMonths || 0);
      if (wMonths > 0) {
        rows.push({
          id: `war-${b.id}`,
          priority: 5,
          title: b.productName || t('Warranty Item', 'वारंटी आइटम'),
          info: b.billNo || '',
          metric: `${wMonths}M`,
          status: t('Warranty', 'वारंटी'),
          statusColor: palette.green,
          iconKind: 'warranty',
          targetTab: 'billing',
        });
      }
    }

    return rows.sort((a, b) => a.priority - b.priority).slice(0, 5);
  }, [safeBills, safeItems, safePurchases, safeRepairs, palette, t]);

  const renderActivityIcon = (kind: string, color: string) => {
    switch (kind) {
      case 'due':
        return <AlertTriangle size={15} color={color} />;
      case 'stock':
        return <Package size={15} color={color} />;
      case 'purchase':
        return <Clock size={15} color={color} />;
      case 'repair':
        return <Wrench size={15} color={color} />;
      default:
        return <ShieldCheck size={15} color={color} />;
    }
  };

  const activePoint =
    selectedPointIdx !== null && cashflowSeries[selectedPointIdx]
      ? cashflowSeries[selectedPointIdx]
      : cashflowSeries.length > 0
      ? cashflowSeries[cashflowSeries.length - 1]
      : null;

  const chartInnerHeight = 250;

  return (
    <View style={styles.rootStack}>
      {/* 1. FOUR EQUAL KPI CARDS */}
      <View style={styles.kpiGrid}>
        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('billing')}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLabel, { color: palette.muted }]}>
              {t("Today's Sales", 'आज की बिक्री')}
            </Text>
            <View style={[styles.iconBadge, { backgroundColor: palette.blueTint }]}>
              <TrendingUp size={15} color={palette.blue} />
            </View>
          </View>
          <Text style={[styles.kpiValue, { color: palette.text }]}>
            {formatRupees(todayStats.salesRs)}
          </Text>
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiMeta, { color: palette.muted }]}>
              {todayStats.count} {t('bills today', 'बिल आज')}
            </Text>
            <ArrowUpRight size={14} color={palette.blue} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('inventory')}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLabel, { color: palette.muted }]}>
              {t('Total Products', 'कुल प्रोडक्ट्स')}
            </Text>
            <View style={[styles.iconBadge, { backgroundColor: palette.blueTint }]}>
              <Package size={15} color={palette.blue} />
            </View>
          </View>
          <Text style={[styles.kpiValue, { color: palette.text }]}>
            {productStats.totalCount}
          </Text>
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiMeta, { color: palette.muted }]}>
              {productStats.totalUnits} {t('units in stock', 'यूनिट स्टॉक में')}
            </Text>
            {productStats.lowStock > 0 && (
              <Text style={{ color: palette.orange, fontSize: 12, fontWeight: '600' }}>
                {productStats.lowStock} {t('low', 'कम')}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('analysis')}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLabel, { color: palette.muted }]}>
              {t('Monthly Revenue', 'मासिक रेवेन्यू')}
            </Text>
            <View style={[styles.iconBadge, { backgroundColor: palette.blueTint }]}>
              <IndianRupee size={15} color={palette.blue} />
            </View>
          </View>
          <Text style={[styles.kpiValue, { color: palette.text }]}>
            {formatRupees(monthlyStats.displayRevenue)}
          </Text>
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiMeta, { color: palette.muted }]}>
              {monthlyStats.isCurrentMonth
                ? t('Current month', 'चालू महीना')
                : t('Recorded sales', 'दर्ज बिक्री')}
            </Text>
            {monthlyStats.growthPct !== null && (
              <Text
                style={{
                  color:
                    monthlyStats.growthPct >= 0 ? palette.green : palette.red,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {monthlyStats.growthPct >= 0 ? '+' : ''}
                {monthlyStats.growthPct}%
              </Text>
            )}
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('analysis')}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLabel, { color: palette.muted }]}>
              {t('Estimated Profit', 'अनुमानित मुनाफा')}
            </Text>
            <View style={[styles.iconBadge, { backgroundColor: palette.greenTint }]}>
              <Wallet size={15} color={palette.green} />
            </View>
          </View>
          <Text
            style={[
              styles.kpiValue,
              {
                color:
                  monthlyStats.displayProfit >= 0 ? palette.green : palette.red,
              },
            ]}
          >
            {formatRupees(monthlyStats.displayProfit)}
          </Text>
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiMeta, { color: palette.muted }]}>
              {t('Net of recorded cost', 'लागत घटाकर')}
            </Text>
            <ArrowUpRight size={14} color={palette.green} />
          </View>
        </TouchableOpacity>
      </View>

      {/* 2. MAIN ANALYTICS GRID: LEFT CASHFLOW GRAPH | RIGHT (REVENUE BY CATEGORY + SALES BY CHANNEL) */}
      <View style={styles.analyticsRow}>
        <View
          style={[
            styles.cashflowCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={{ gap: 2 }}>
              <Text style={[styles.cardHeading, { color: palette.text }]}>
                {t('Cashflow & Sales Overview', 'कैशफ्लो व बिक्री ओवरव्यू')}
              </Text>
              <Text style={[styles.kpiMeta, { color: palette.muted }]}>
                {t('Selected Period:', 'चुनी अवधि:')}{' '}
                <Text style={{ color: palette.blue, fontWeight: '700' }}>
                  {formatRupees(periodTotalSales)}
                </Text>
              </Text>
            </View>

            <View style={styles.periodPillsRow}>
              {(
                [
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: '12m', label: '12 Months' },
                  { id: 'custom', label: t('Custom', 'कस्टम') },
                ] as const
              ).map((p) => {
                const active = period === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.periodBtn,
                      {
                        backgroundColor: active ? palette.blue : palette.cardSub,
                        borderColor: active ? palette.blue : palette.border,
                      },
                    ]}
                    onPress={() => {
                      setPeriod(p.id);
                      setSelectedPointIdx(null);
                    }}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : palette.text,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {period === 'custom' && (
            <View style={styles.customInputsRow}>
              <TextInput
                style={[
                  styles.customDateField,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder="Start YYYY-MM-DD"
                placeholderTextColor={palette.muted}
                value={customFrom}
                onChangeText={setCustomFrom}
              />
              <TextInput
                style={[
                  styles.customDateField,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder="End YYYY-MM-DD"
                placeholderTextColor={palette.muted}
                value={customTo}
                onChangeText={setCustomTo}
              />
            </View>
          )}

          <View
            style={[
              styles.tooltipStrip,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            {activePoint ? (
              <Text style={[styles.kpiMeta, { color: palette.text }]}>
                <Text style={{ fontWeight: '700' }}>{activePoint.label}</Text>
                {'  •  '}
                <Text style={{ color: palette.blue, fontWeight: '700' }}>
                  {formatRupees(activePoint.value)}
                </Text>
                {'  •  '}
                {activePoint.billsCount} {t('bills', 'बिल')}
              </Text>
            ) : (
              <Text style={[styles.kpiMeta, { color: palette.muted }]}>
                {t('No sales data for this period.', 'इस अवधि में बिक्री डेटा नहीं है।')}
              </Text>
            )}
          </View>

          {cashflowSeries.length === 0 || periodTotalSales <= 0 ? (
            <View
              style={[
                styles.emptyChartState,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.itemLabel, { color: palette.text }]}>
                {t('No sales recorded in this period', 'इस अवधि में कोई बिक्री दर्ज नहीं है')}
              </Text>
              <Text style={[styles.kpiMeta, { color: palette.muted }]}>
                {t(
                  'Record sales in Billing & POS to view cashflow trends.',
                  'कैशफ्लो देखने के लिए Billing & POS में बिक्री दर्ज करें।'
                )}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.lineChartBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={[styles.yAxisColumn, { height: chartInnerHeight }]}>
                <Text style={[styles.axisLbl, { color: palette.muted }]}>
                  {formatRupees(yScale.max)}
                </Text>
                <Text style={[styles.axisLbl, { color: palette.muted }]}>
                  {formatRupees(yScale.mid)}
                </Text>
                <Text style={[styles.axisLbl, { color: palette.muted }]}>
                  {formatRupees(yScale.min)}
                </Text>
              </View>

              <View
                style={{ flex: 1 }}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 40) setChartPlotWidth(w);
                }}
              >
                <View
                  style={[
                    styles.plotCanvas,
                    {
                      height: chartInnerHeight,
                      borderBottomColor: palette.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.gridLineMid,
                      { borderTopColor: palette.border },
                    ]}
                  />

                  {cashflowSeries.map((pt, idx) => {
                    const ratio = Math.min(1, Math.max(0, pt.value / yScale.max));
                    const ptHeight = Math.round(ratio * (chartInnerHeight - 18));
                    const slotWidth = chartPlotWidth / cashflowSeries.length;
                    const centerX = slotWidth * idx + slotWidth / 2;
                    const topY = chartInnerHeight - 10 - ptHeight;
                    const isFocused = selectedPointIdx === idx;

                    return (
                      <React.Fragment key={`${pt.label}-${idx}`}>
                        {pt.value > 0 && (
                          <View
                            style={{
                              position: 'absolute',
                              left: centerX - Math.min(24, slotWidth * 0.36),
                              top: topY,
                              width: Math.min(48, slotWidth * 0.72),
                              height: Math.max(4, chartInnerHeight - 10 - topY),
                              backgroundColor: palette.blueSoft,
                              opacity: 0.45,
                              borderTopLeftRadius: 6,
                              borderTopRightRadius: 6,
                            }}
                          />
                        )}

                        {idx < cashflowSeries.length - 1 &&
                          (() => {
                            const nextPt = cashflowSeries[idx + 1];
                            const nextRatio = Math.min(
                              1,
                              Math.max(0, nextPt.value / yScale.max)
                            );
                            const nextTopY =
                              chartInnerHeight -
                              10 -
                              Math.round(nextRatio * (chartInnerHeight - 18));
                            const nextCenterX =
                              slotWidth * (idx + 1) + slotWidth / 2;
                            const dx = nextCenterX - centerX;
                            const dy = nextTopY - topY;
                            const segLen = Math.sqrt(dx * dx + dy * dy);
                            const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

                            return (
                              <View
                                style={{
                                  position: 'absolute',
                                  left: centerX,
                                  top: topY,
                                  width: segLen,
                                  height: 2.5,
                                  backgroundColor: palette.blue,
                                  transformOrigin: 'left center',
                                  transform: [{ rotate: `${angleDeg}deg` }],
                                }}
                              />
                            );
                          })()}

                        <TouchableOpacity
                          style={{
                            position: 'absolute',
                            left: centerX - (isFocused ? 6.5 : 5),
                            top: topY - (isFocused ? 6.5 : 5),
                            width: isFocused ? 13 : 10,
                            height: isFocused ? 13 : 10,
                            borderRadius: isFocused ? 6.5 : 5,
                            backgroundColor: isFocused ? '#FFFFFF' : palette.blue,
                            borderWidth: 2,
                            borderColor: palette.blue,
                          }}
                          onPress={() => setSelectedPointIdx(idx)}
                          accessibilityLabel={`${pt.label}: ${formatRupees(pt.value)}`}
                        />
                      </React.Fragment>
                    );
                  })}
                </View>

                <View style={styles.xAxisRow}>
                  {cashflowSeries.map((pt, idx) => (
                    <TouchableOpacity
                      key={`x-${pt.label}-${idx}`}
                      style={styles.xAxisTick}
                      onPress={() => setSelectedPointIdx(idx)}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.axisLbl,
                          {
                            color:
                              selectedPointIdx === idx
                                ? palette.blue
                                : palette.muted,
                            fontWeight:
                              selectedPointIdx === idx ? '700' : '500',
                          },
                        ]}
                      >
                        {pt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Right (~35%): Revenue by Category + Sales by Channel */}
        <View style={styles.rightStackCol}>
          <View
            style={[
              styles.categoryCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={{ gap: 2 }}>
                <Text style={[styles.cardHeading, { color: palette.text }]}>
                  {t('Revenue by Category', 'कैटेगरी अनुसार रेवेन्यू')}
                </Text>
                {categoryRevenue.sumAll > 0 && (
                  <Text style={[styles.kpiMeta, { color: palette.muted }]}>
                    {categoryRevenue.entries.length}{' '}
                    {t('categories', 'कैटेगरी')} •{' '}
                    {formatRupees(categoryRevenue.sumAll)}
                  </Text>
                )}
              </View>
              <TouchableOpacity onPress={() => onNavigate('analysis')}>
                <Text style={{ color: palette.blue, fontSize: 12.5, fontWeight: '600' }}>
                  {t('Analytics', 'रिपोर्ट')}
                </Text>
              </TouchableOpacity>
            </View>

            {categoryRevenue.entries.length === 0 ? (
              <View
                style={[
                  styles.emptyCompact,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.kpiMeta, { color: palette.muted, textAlign: 'center' }]}>
                  {t(
                    'No category revenue in this period.',
                    'इस अवधि में कोई कैटेगरी रेवेन्यू नहीं है।'
                  )}
                </Text>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                {categoryRevenue.entries.map((cat) => (
                  <TouchableOpacity
                    key={cat.name}
                    style={{ gap: 4 }}
                    onPress={() => onNavigate('analysis')}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.itemLabel, { color: palette.text }]}>
                        {cat.name}
                      </Text>
                      <Text style={[styles.itemLabel, { color: palette.text }]}>
                        {formatRupees(cat.amount)}{' '}
                        <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '500' }}>
                          ({cat.sharePct}%)
                        </Text>
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.thinTrack,
                        { backgroundColor: palette.cardSub },
                      ]}
                    >
                      <View
                        style={[
                          styles.thinFill,
                          {
                            width: `${Math.min(100, Math.max(0, cat.sharePct))}%`,
                            backgroundColor: palette.blue,
                          },
                        ]}
                      />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View
            style={[
              styles.channelCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.cardHeading, { color: palette.text }]}>
                {t('Sales by Channel', 'पेमेंट चैनल बिक्री')}
              </Text>
              {channelHover && (
                <Text style={{ color: palette.blue, fontSize: 12, fontWeight: '600' }}>
                  {channelHover === 'UPI'
                    ? `UPI: ${formatRupees(channelSplit.upiRs)} (${channelSplit.upiPct}%)`
                    : `Cash: ${formatRupees(channelSplit.cashRs)} (${channelSplit.cashPct}%)`}
                </Text>
              )}
            </View>

            {channelSplit.total <= 0 ? (
              <View
                style={[
                  styles.emptyCompact,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.kpiMeta, { color: palette.muted }]}>
                  {t('No channel sales recorded yet.', 'अभी चैनल बिक्री दर्ज नहीं है।')}
                </Text>
              </View>
            ) : (
              <View style={styles.donutLayout}>
                <TouchableOpacity
                  style={[
                    styles.compactDonut,
                    {
                      borderColor: palette.blue,
                      backgroundColor: palette.cardSub,
                    },
                  ]}
                  onPress={() =>
                    setChannelHover((prev) => (prev === 'UPI' ? 'CASH' : 'UPI'))
                  }
                >
                  <Text style={{ color: palette.muted, fontSize: 10.5, fontWeight: '600' }}>
                    {t('Total', 'कुल')}
                  </Text>
                  <Text style={{ color: palette.text, fontSize: 13.5, fontWeight: '700' }}>
                    {formatRupees(channelSplit.total)}
                  </Text>
                </TouchableOpacity>

                <View style={{ flex: 1, gap: 8 }}>
                  <TouchableOpacity
                    style={[
                      styles.channelBox,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor:
                          channelHover === 'UPI' ? palette.blue : palette.border,
                      },
                    ]}
                    onPress={() =>
                      setChannelHover((prev) => (prev === 'UPI' ? null : 'UPI'))
                    }
                  >
                    <View style={styles.inlineGap8}>
                      <Smartphone size={15} color={palette.blue} />
                      <Text style={[styles.itemLabel, { color: palette.text }]}>
                        UPI ({channelSplit.upiPct}%)
                      </Text>
                    </View>
                    <Text style={{ color: palette.blue, fontSize: 13.5, fontWeight: '700' }}>
                      {formatRupees(channelSplit.upiRs)}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.channelBox,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor:
                          channelHover === 'CASH' ? palette.green : palette.border,
                      },
                    ]}
                    onPress={() =>
                      setChannelHover((prev) => (prev === 'CASH' ? null : 'CASH'))
                    }
                  >
                    <View style={styles.inlineGap8}>
                      <Banknote size={15} color={palette.green} />
                      <Text style={[styles.itemLabel, { color: palette.text }]}>
                        {t('Cash', 'कैश')} ({channelSplit.cashPct}%)
                      </Text>
                    </View>
                    <Text style={{ color: palette.green, fontSize: 13.5, fontWeight: '700' }}>
                      {formatRupees(channelSplit.cashRs)}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* 3. TODAY'S ACTIVITY CLEAN TABLE */}
      <View
        style={[
          styles.todayCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.inlineGap8}>
            <CalendarDays size={17} color={palette.blue} />
            <Text style={[styles.cardHeading, { color: palette.text }]}>
              {t("Today's Activity", 'आज की गतिविधि')}
            </Text>
          </View>
          <TouchableOpacity onPress={() => onNavigate('records')}>
            <Text style={{ color: palette.blue, fontSize: 12.5, fontWeight: '600' }}>
              {t('View All', 'सभी देखें')}
            </Text>
          </TouchableOpacity>
        </View>

        {todaysActivities.length === 0 ? (
          <View
            style={[
              styles.emptyCompact,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.kpiMeta, { color: palette.muted }]}>
              {t(
                'No urgent dues, low-stock items, or service alerts.',
                'कोई बकाया, कम स्टॉक या सर्विस अलर्ट नहीं है।'
              )}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.tableBox,
              { borderColor: palette.border, backgroundColor: palette.cardSub },
            ]}
          >
            <View
              style={[
                styles.tableHeaderRow,
                { borderBottomColor: palette.border },
              ]}
            >
              <Text style={[styles.thText, styles.colActivity, { color: palette.muted }]}>
                {t('Activity', 'गतिविधि')}
              </Text>
              <Text style={[styles.thText, styles.colInfo, { color: palette.muted }]}>
                {t('Reference', 'विवरण')}
              </Text>
              <Text style={[styles.thText, styles.colMetric, { color: palette.muted }]}>
                {t('Amount / Qty', 'राशि / मात्रा')}
              </Text>
              <Text style={[styles.thText, styles.colStatus, { color: palette.muted }]}>
                {t('Status', 'स्थिति')}
              </Text>
              <Text style={[styles.thText, styles.colAction, { color: palette.muted }]}>
                {t('Action', 'कार्रवाई')}
              </Text>
            </View>

            {todaysActivities.map((act, idx) => {
              const isLast = idx === todaysActivities.length - 1;
              return (
                <TouchableOpacity
                  key={act.id}
                  style={[
                    styles.tableBodyRow,
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.border,
                    },
                  ]}
                  onPress={() => onNavigate(act.targetTab)}
                >
                  <View style={[styles.colActivity, styles.inlineGap8]}>
                    {renderActivityIcon(act.iconKind, act.statusColor)}
                    <Text
                      numberOfLines={1}
                      style={[styles.itemLabel, { color: palette.text, flex: 1 }]}
                    >
                      {act.title}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[styles.kpiMeta, styles.colInfo, { color: palette.muted }]}
                  >
                    {act.info || '-'}
                  </Text>

                  <Text
                    numberOfLines={1}
                    style={[styles.itemLabel, styles.colMetric, { color: palette.text }]}
                  >
                    {act.metric || '-'}
                  </Text>

                  <View style={styles.colStatus}>
                    <View
                      style={[
                        styles.statusBadge,
                        { borderColor: act.statusColor },
                      ]}
                    >
                      <Text
                        style={{
                          color: act.statusColor,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {act.status}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.colAction}>
                    <Text style={{ color: palette.blue, fontSize: 12, fontWeight: '600' }}>
                      {t('Open', 'खोलें')}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* 4. QUICK ACTIONS */}
      <View style={styles.quickRow}>
        <TouchableOpacity
          style={[
            styles.quickCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('billing')}
        >
          <View style={[styles.quickIcon, { backgroundColor: palette.blueTint }]}>
            <ReceiptText size={15} color={palette.blue} />
          </View>
          <Text style={[styles.itemLabel, { color: palette.text }]}>
            {t('New Bill (POS)', 'नया बिल (POS)')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('inventory')}
        >
          <View style={[styles.quickIcon, { backgroundColor: palette.blueTint }]}>
            <Plus size={15} color={palette.blue} />
          </View>
          <Text style={[styles.itemLabel, { color: palette.text }]}>
            {t('Add Product', 'सामान जोड़ें')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('customers')}
        >
          <View style={[styles.quickIcon, { backgroundColor: palette.blueTint }]}>
            <Users size={15} color={palette.blue} />
          </View>
          <Text style={[styles.itemLabel, { color: palette.text }]}>
            {t('Customers & Dues', 'ग्राहक व बकाया')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => onNavigate('records')}
        >
          <View style={[styles.quickIcon, { backgroundColor: palette.blueTint }]}>
            <ShoppingCart size={15} color={palette.blue} />
          </View>
          <Text style={[styles.itemLabel, { color: palette.text }]}>
            {t('Record Purchase', 'खरीद दर्ज करें')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rootStack: {
    gap: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  inlineGap8: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeading: {
    fontSize: 16.5,
    fontWeight: '600',
  },
  itemLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  kpiMeta: {
    fontSize: 12,
    fontWeight: '500',
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 1. KPI Cards
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    minWidth: 210,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  kpiLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  kpiValue: {
    fontSize: 23,
    fontWeight: '700',
  },

  // 2. Analytics Grid (Left Graph | Right Stacked Category + Channel)
  analyticsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    alignItems: 'stretch',
  },
  cashflowCard: {
    flex: 1.85,
    minWidth: 460,
    padding: 18,
    borderRadius: 15,
    borderWidth: 1,
    gap: 10,
    justifyContent: 'space-between',
  },
  rightStackCol: {
    flex: 1,
    minWidth: 320,
    gap: 14,
    justifyContent: 'flex-start',
  },
  categoryCard: {
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    gap: 10,
  },
  channelCard: {
    flex: 1,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    gap: 12,
    justifyContent: 'center',
  },
  periodPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  periodBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  customInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  customDateField: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12.5,
  },
  tooltipStrip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  lineChartBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    gap: 10,
  },
  yAxisColumn: {
    justifyContent: 'space-between',
    minWidth: 56,
  },
  plotCanvas: {
    position: 'relative',
    borderBottomWidth: 1,
  },
  gridLineMid: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    borderTopWidth: 1,
    opacity: 0.5,
  },
  xAxisRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  xAxisTick: {
    flex: 1,
    alignItems: 'center',
  },
  axisLbl: {
    fontSize: 11,
    fontWeight: '500',
  },
  emptyChartState: {
    height: 274,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 4,
  },
  emptyCompact: {
    paddingVertical: 18,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thinTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  thinFill: {
    height: '100%',
    borderRadius: 3,
  },
  donutLayout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
  },
  compactDonut: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 7,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  channelBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },

  // 3. Today's Activity Table
  todayCard: {
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    gap: 10,
  },
  tableBox: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  thText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  tableBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  colActivity: {
    flex: 1.6,
    minWidth: 160,
  },
  colInfo: {
    flex: 1.1,
    minWidth: 110,
  },
  colMetric: {
    flex: 0.9,
    minWidth: 90,
    textAlign: 'right',
  },
  colStatus: {
    width: 105,
    alignItems: 'flex-end',
  },
  colAction: {
    width: 60,
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },

  // 4. Compact Quick Actions
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  quickCard: {
    flex: 1,
    minWidth: 185,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});