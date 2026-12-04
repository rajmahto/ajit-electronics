import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import Svg, { Circle, G, Rect, Line, Text as SvgText } from 'react-native-svg';
import {
  TrendingUp,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Printer,
  FileSpreadsheet,
  FileText,
  Check,
  Calendar,
  Package,
  Award,
  Layers,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';

export interface AnalysisPalette {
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

type DatePreset = 'today' | '7d' | 'this_month' | 'this_year' | 'custom';
type AnalyticsTab = 'overview' | 'sales_dues' | 'earnings' | 'stock_cat';

interface ProductEarningRow {
  key: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  currentStock: number;
  soldQty: number;
  revenuePaise: number;
  costPaise: number;
  earningPaise: number;
  marginPct: number;
}

const formatInr = (paise: number): string => {
  const rs = (Number.isFinite(paise) ? paise : 0) / 100;
  return `₹${rs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

const parseDateSafe = (raw: any): Date | null => {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  const s = String(raw).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) {
    const dt = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const ts = Date.parse(s);
  return Number.isNaN(ts) ? null : new Date(ts);
};

const toIsoDay = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const cleanPhone = (raw: any): string =>
  String(raw || '').replace(/\D/g, '').slice(-10);

const SimplePieChart: React.FC<{
  slices: { label: string; value: number; amountLabel: string; color: string }[];
  palette: AnalysisPalette;
}> = ({ slices, palette }) => {
  const total = slices.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const size = 152;
  const cx = size / 2;
  const cy = size / 2;
  const r = 52;
  const circumference = 2 * Math.PI * r;

  if (total <= 0) {
    return (
      <View style={styles.emptyPieBox}>
        <Text style={[styles.mutedTxt, { color: palette.muted }]}>—</Text>
      </View>
    );
  }

  let acc = 0;

  return (
    <View style={styles.pieWrapper}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${cx}, ${cy}`}>
          {slices.map((sl, idx) => {
            const val = Math.max(0, sl.value);
            if (val <= 0) return null;
            const frac = val / total;
            const dash = frac * circumference;
            const dashOffset = -acc * circumference;
            acc += frac;

            return (
              <Circle
                key={`${sl.label}-${idx}`}
                cx={cx}
                cy={cy}
                r={r}
                stroke={sl.color}
                strokeWidth={22}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={dashOffset}
                fill="transparent"
              />
            );
          })}
        </G>
        <SvgText
          x={cx}
          y={cy + 4}
          fontSize="11.5"
          fontWeight="700"
          fill={palette.text}
          textAnchor="middle"
        >
          100%
        </SvgText>
      </Svg>

      <View style={styles.legendCol}>
        {slices.map((sl, idx) => {
          const pct =
            total > 0 ? Math.round((Math.max(0, sl.value) / total) * 100) : 0;
          return (
            <View key={`${sl.label}-lg-${idx}`} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: sl.color }]} />
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[styles.legendTxt, { color: palette.text }]}
                >
                  {sl.label} ({pct}%)
                </Text>
                <Text style={[styles.captionTxt, { color: palette.muted }]}>
                  {sl.amountLabel}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export const DesktopAnalysisView: React.FC<{
  palette: AnalysisPalette;
  shopName?: string;
}> = ({ palette }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const { items, bills, purchases } = invCtx || {};

  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const safePurchases: any[] = Array.isArray(purchases) ? purchases : [];

  const [preset, setPreset] = useState<DatePreset>('this_month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [searchText, setSearchText] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const tm = setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(tm);
  }, [notice]);

  const now = useMemo(() => new Date(), []);

  const dateBounds = useMemo(() => {
    const endToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59
    );

    if (preset === 'today') {
      return {
        from: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        to: endToday,
      };
    }
    if (preset === '7d') {
      return {
        from: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6),
        to: endToday,
      };
    }
    if (preset === 'this_year') {
      return {
        from: new Date(now.getFullYear(), 0, 1),
        to: endToday,
      };
    }
    if (preset === 'custom') {
      const f = customFrom ? parseDateSafe(customFrom) : null;
      const tDt = customTo ? parseDateSafe(customTo) : null;
      const tEnd = tDt
        ? new Date(tDt.getFullYear(), tDt.getMonth(), tDt.getDate(), 23, 59, 59)
        : endToday;
      return { from: f, to: tEnd };
    }
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1),
      to: endToday,
    };
  }, [preset, customFrom, customTo, now]);

  const inRange = (rawDate: any): boolean => {
    const dt = parseDateSafe(rawDate);
    if (!dt) return preset === 'this_month';
    if (dateBounds.from && dt < dateBounds.from) return false;
    if (dateBounds.to && dt > dateBounds.to) return false;
    return true;
  };

  const catalogById = useMemo(() => {
    const map: Record<string, any> = {};
    for (const it of safeItems) {
      if (it?.id) map[String(it.id)] = it;
    }
    return map;
  }, [safeItems]);

  const catalogByName = useMemo(() => {
    const map: Record<string, any> = {};
    for (const it of safeItems) {
      if (it?.name) map[String(it.name).trim().toLowerCase()] = it;
    }
    return map;
  }, [safeItems]);

  const getLineCostPaise = (b: any): number => {
    const qty = Math.max(1, Number(b?.qty || 1));
    if (typeof b?.costPricePaise === 'number' && b.costPricePaise > 0) {
      return b.costPricePaise * qty;
    }
    const prod =
      (b?.productId && catalogById[String(b.productId)]) ||
      (b?.productName &&
        catalogByName[String(b.productName).trim().toLowerCase()]) ||
      null;
    if (prod && Number(prod.costPricePaise || 0) > 0) {
      return Number(prod.costPricePaise) * qty;
    }
    return 0;
  };

  const periodBills = useMemo(() => {
    return safeBills.filter((b) => {
      if (!b) return false;
      const st = String(b.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'refunded') return false;
      return inRange(b.billDate || b.purchasedDateLabel || b.createdAt || b.date);
    });
  }, [safeBills, dateBounds, preset]);

  const metrics = useMemo(() => {
    let salesPaise = 0;
    let costPaise = 0;
    let paidPaise = 0;
    let duePaise = 0;
    let upiPaise = 0;
    let cashPaise = 0;
    let fullCount = 0;
    let partialCount = 0;
    let qtyTotal = 0;

    const byCustomer: Record<
      string,
      { name: string; phone: string; bills: number; totalPaise: number; duePaise: number }
    > = {};

    const byCategory: Record<
      string,
      { category: string; bills: number; revenuePaise: number; earningPaise: number }
    > = {};

    for (const b of periodBills) {
      const tot = Math.max(0, Number(b.totalPaise || 0));
      const cogs = getLineCostPaise(b);
      const paid = Math.max(
        0,
        Number(b.paidPaise !== undefined ? b.paidPaise : tot)
      );
      const due = Math.max(0, tot - paid);
      const qty = Math.max(1, Number(b.qty || 1));

      salesPaise += tot;
      costPaise += cogs;
      paidPaise += paid;
      duePaise += due;
      qtyTotal += qty;

      if (due > 0 || String(b.paymentType || '').toLowerCase() === 'partial') {
        partialCount += 1;
      } else {
        fullCount += 1;
      }

      if (String(b.paymentMode || 'UPI').toUpperCase() === 'CASH') {
        cashPaise += paid;
      } else {
        upiPaise += paid;
      }

      const ph = cleanPhone(b.customerPhone);
      const nm = String(b.customerName || t('Walk-in Customer', 'ग्राहक')).trim();
      const cKey = ph || nm.toLowerCase();
      if (!byCustomer[cKey]) {
        byCustomer[cKey] = {
          name: nm,
          phone: ph,
          bills: 0,
          totalPaise: 0,
          duePaise: 0,
        };
      }
      byCustomer[cKey].bills += 1;
      byCustomer[cKey].totalPaise += tot;
      byCustomer[cKey].duePaise += due;

      const cat = String(b.category || 'Other').trim() || 'Other';
      const catKey = cat.toLowerCase();
      if (!byCategory[catKey]) {
        byCategory[catKey] = {
          category: cat,
          bills: 0,
          revenuePaise: 0,
          earningPaise: 0,
        };
      }
      byCategory[catKey].bills += 1;
      byCategory[catKey].revenuePaise += tot;
      byCategory[catKey].earningPaise += tot - cogs;
    }

    const purchasesPaise = safePurchases
      .filter((p) => p && p.status !== 'Cancelled' && inRange(p.purchaseDate || p.date || p.createdAt))
      .reduce((s, p) => s + Math.max(0, Number(p.totalPaise || p.grandTotalPaise || 0)), 0);

    const grossProfitPaise = salesPaise - costPaise;
    const avgBillPaise =
      periodBills.length > 0 ? Math.round(salesPaise / periodBills.length) : 0;

    return {
      billsCount: periodBills.length,
      qtyTotal,
      salesPaise,
      costPaise,
      grossProfitPaise,
      purchasesPaise,
      paidPaise,
      duePaise,
      upiPaise,
      cashPaise,
      fullCount,
      partialCount,
      avgBillPaise,
      topCustomers: Object.values(byCustomer).sort(
        (a, b) => b.totalPaise - a.totalPaise
      ),
      categoriesBreakdown: Object.values(byCategory).sort(
        (a, b) => b.revenuePaise - a.revenuePaise
      ),
    };
  }, [periodBills, safePurchases, catalogById, catalogByName, dateBounds, preset, t]);

  const stockSummary = useMemo(() => {
    const active = safeItems.filter((it) => !it?.archived);
    let totalUnits = 0;
    let totalValuePaise = 0;
    let lowStock = 0;
    let outOfStock = 0;

    for (const it of active) {
      const q = Math.max(0, Number(it.currentStock || 0));
      const c = Math.max(0, Number(it.costPricePaise || 0));
      const minA = Math.max(0, Number(it.minStockAlert ?? 5));
      totalUnits += q;
      totalValuePaise += q * c;
      if (q <= 0) outOfStock += 1;
      else if (q <= minA) lowStock += 1;
    }

    return {
      totalProducts: active.length,
      totalUnits,
      totalValuePaise,
      lowStock,
      outOfStock,
    };
  }, [safeItems]);

  const productEarnings = useMemo((): ProductEarningRow[] => {
    const map = new Map<string, ProductEarningRow>();

    for (const it of safeItems) {
      if (it?.archived) continue;
      const name = String(it.name || '').trim() || 'Item';
      const key = name.toLowerCase();
      map.set(key, {
        key,
        name,
        brand: String(it.brand || 'Generic'),
        category: String(it.customCategory || it.category || 'Other'),
        unit: String(it.unit || 'Piece'),
        currentStock: Math.max(0, Number(it.currentStock || 0)),
        soldQty: 0,
        revenuePaise: 0,
        costPaise: 0,
        earningPaise: 0,
        marginPct: 0,
      });
    }

    for (const b of periodBills) {
      const name = String(b.productName || 'Item').trim() || 'Item';
      const key = name.toLowerCase();
      const qty = Math.max(1, Number(b.qty || 1));
      const rev = Math.max(0, Number(b.totalPaise || 0));
      const cogs = getLineCostPaise(b);

      if (!map.has(key)) {
        map.set(key, {
          key,
          name,
          brand: String(b.brand || 'Generic'),
          category: String(b.category || 'Other'),
          unit: String(b.unit || 'Piece'),
          currentStock: 0,
          soldQty: 0,
          revenuePaise: 0,
          costPaise: 0,
          earningPaise: 0,
          marginPct: 0,
        });
      }

      const row = map.get(key)!;
      row.soldQty += qty;
      row.revenuePaise += rev;
      row.costPaise += cogs;
      row.earningPaise = row.revenuePaise - row.costPaise;
      row.marginPct =
        row.revenuePaise > 0
          ? Math.round((row.earningPaise / row.revenuePaise) * 1000) / 10
          : 0;
    }

    const q = searchText.trim().toLowerCase();
    return Array.from(map.values())
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.brand.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
      )
      .sort((a, b) => b.revenuePaise - a.revenuePaise);
  }, [safeItems, periodBills, searchText, catalogById, catalogByName]);

  const chartBars = useMemo(() => {
    const map: Record<
      string,
      { label: string; salesPaise: number; earningPaise: number; bills: number }
    > = {};
    for (const b of periodBills) {
      const dt = parseDateSafe(b.billDate || b.purchasedDateLabel || b.createdAt || b.date);
      const key = dt ? toIsoDay(dt) : toIsoDay(now);
      const label = dt
        ? dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
        : key;
      const tot = Math.max(0, Number(b.totalPaise || 0));
      const earn = tot - getLineCostPaise(b);
      if (!map[key]) {
        map[key] = { label, salesPaise: 0, earningPaise: 0, bills: 0 };
      }
      map[key].salesPaise += tot;
      map[key].earningPaise += earn;
      map[key].bills += 1;
    }
    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v);
  }, [periodBills, now, catalogById, catalogByName]);

  const activeBar =
    selectedIdx !== null && chartBars[selectedIdx]
      ? chartBars[selectedIdx]
      : chartBars[chartBars.length - 1] || null;

  const handlePrintOrPdf = (msg: string) => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.print === 'function'
    ) {
      window.print();
    }
    setNotice(msg);
  };

  const handleExportCsv = () => {
    const rows = [
      ['Product', 'Brand', 'Category', 'Sold', 'Revenue', 'Cost', 'Earning'],
      ...productEarnings.map((p) => [
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.brand.replace(/"/g, '""')}"`,
        `"${p.category.replace(/"/g, '""')}"`,
        String(p.soldQty),
        (p.revenuePaise / 100).toFixed(2),
        (p.costPaise / 100).toFixed(2),
        (p.earningPaise / 100).toFixed(2),
      ]),
    ];
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof document !== 'undefined'
    ) {
      const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], {
        type: 'text/csv;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ajit-enterprises-analytics-${toIsoDay(now)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setNotice(t('Excel/CSV report downloaded.', 'Excel/CSV रिपोर्ट डाउनलोड हो गई।'));
  };

  const maxBarVal = Math.max(1, ...chartBars.map((b) => b.salesPaise));
  const barW = 30;
  const barGap = 18;
  const svgW = Math.max(340, chartBars.length * (barW + barGap) + 32);

  return (
    <View style={styles.root}>
      {!!notice && (
        <View
          style={[
            styles.noticeBar,
            { backgroundColor: palette.greenTint, borderColor: palette.green },
          ]}
        >
          <Check size={14} color={palette.green} />
          <Text style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}>
            {notice}
          </Text>
        </View>
      )}

      {/* Filter & Export Bar (No duplicate page heading) */}
      <View
        style={[
          styles.topBarCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.rowWrapBetween}>
          <View style={styles.inlineGap8}>
            <Calendar size={15} color={palette.blue} />
            {(
              [
                { id: 'today', label: t('Today', 'आज') },
                { id: '7d', label: t('7 Days', '7 दिन') },
                { id: 'this_month', label: t('This Month', 'इस महीना') },
                { id: 'this_year', label: t('This Year', 'इस साल') },
                { id: 'custom', label: t('Custom', 'कस्टम') },
              ] as { id: DatePreset; label: string }[]
            ).map((pr) => {
              const active = preset === pr.id;
              return (
                <TouchableOpacity
                  key={pr.id}
                  onPress={() => {
                    setPreset(pr.id);
                    setSelectedIdx(null);
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {pr.label}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {preset === 'custom' && (
              <View style={styles.inlineGap6}>
                <TextInput
                  style={[
                    styles.dateField,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder="From YYYY-MM-DD"
                  placeholderTextColor={palette.muted}
                  value={customFrom}
                  onChangeText={setCustomFrom}
                />
                <TextInput
                  style={[
                    styles.dateField,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder="To YYYY-MM-DD"
                  placeholderTextColor={palette.muted}
                  value={customTo}
                  onChangeText={setCustomTo}
                />
              </View>
            )}
          </View>

          <View style={styles.inlineGap8}>
            <TouchableOpacity
              onPress={() =>
                handlePrintOrPdf(
                  t('Save as PDF dialog opened.', 'PDF सेव विंडो खोली गई।')
                )
              }
              style={[
                styles.actionChip,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <FileText size={13.5} color={palette.red} />
              <Text style={[styles.actionTxt, { color: palette.text }]}>PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleExportCsv}
              style={[
                styles.actionChip,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <FileSpreadsheet size={13.5} color={palette.green} />
              <Text style={[styles.actionTxt, { color: palette.text }]}>Excel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handlePrintOrPdf(t('Print view opened.', 'प्रिंट व्यू खोला गया।'))
              }
              style={[
                styles.actionChip,
                { backgroundColor: palette.blueTint, borderColor: palette.blue },
              ]}
            >
              <Printer size={13.5} color={palette.blue} />
              <Text style={[styles.actionTxt, { color: palette.blue }]}>
                {t('Print', 'प्रिंट')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4 Clean Sub-Tabs */}
        <View style={styles.inlineGap8}>
          {(
            [
              { id: 'overview', label: t('Overview', 'ओवरव्यू') },
              { id: 'sales_dues', label: t('Sales & Dues', 'बिक्री व बकाया') },
              {
                id: 'earnings',
                label: t('Product Earnings', 'प्रोडक्ट कमाई'),
              },
              {
                id: 'stock_cat',
                label: t('Category & Stock', 'कैटेगरी व स्टॉक'),
              },
            ] as { id: AnalyticsTab; label: string }[]
          ).map((tb) => {
            const active = activeTab === tb.id;
            return (
              <TouchableOpacity
                key={tb.id}
                onPress={() => setActiveTab(tb.id)}
                style={[
                  styles.modeTab,
                  {
                    backgroundColor: active ? palette.blue : palette.cardSub,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : palette.text,
                    fontSize: 12.5,
                    fontWeight: '700',
                  }}
                >
                  {tb.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 4 Summary KPI Cards */}
      <View style={styles.kpiRow}>
        <View
          style={[
            styles.kpiBox,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Total Sales', 'कुल बिक्री')}
            </Text>
            <TrendingUp size={15} color={palette.blue} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {formatInr(metrics.salesPaise)}
          </Text>
          <Text style={[styles.captionTxt, { color: palette.muted }]}>
            {metrics.billsCount} {t('bills', 'बिल')} • {metrics.qtyTotal}{' '}
            {t('items sold', 'बिके आइटम')} • {t('Avg:', 'औसत:')}{' '}
            {formatInr(metrics.avgBillPaise)}
          </Text>
        </View>

        <View
          style={[
            styles.kpiBox,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Gross Profit', 'सकल मुनाफा')}
            </Text>
            <Wallet size={15} color={palette.green} />
          </View>
          <Text
            style={[
              styles.kpiVal,
              { color: metrics.grossProfitPaise >= 0 ? palette.green : palette.red },
            ]}
          >
            {formatInr(metrics.grossProfitPaise)}
          </Text>
          <Text style={[styles.captionTxt, { color: palette.muted }]}>
            {t('Sales:', 'बिक्री:')} {formatInr(metrics.salesPaise)} •{' '}
            {t('Cost:', 'लागत:')} {formatInr(metrics.costPaise)}
          </Text>
        </View>

        <View
          style={[
            styles.kpiBox,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Paid Amount', 'जमा राशि')}
            </Text>
            <CheckCircle2 size={15} color={palette.green} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.green }]}>
            {formatInr(metrics.paidPaise)}
          </Text>
          <Text style={[styles.captionTxt, { color: palette.muted }]}>
            UPI {formatInr(metrics.upiPaise)} • {t('Cash', 'कैश')}{' '}
            {formatInr(metrics.cashPaise)}
          </Text>
        </View>

        <View
          style={[
            styles.kpiBox,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Due Amount', 'बकाया राशि')}
            </Text>
            <AlertCircle size={15} color={palette.red} />
          </View>
          <Text
            style={[
              styles.kpiVal,
              { color: metrics.duePaise > 0 ? palette.red : palette.text },
            ]}
          >
            {formatInr(metrics.duePaise)}
          </Text>
          <Text style={[styles.captionTxt, { color: palette.muted }]}>
            {t('Full:', 'पूरा:')} {metrics.fullCount} •{' '}
            {t('Partial:', 'आंशिक:')} {metrics.partialCount}
          </Text>
        </View>
      </View>

      {/* ================= TAB 1: OVERVIEW ================= */}
      {activeTab === 'overview' && (
        <View style={{ gap: 14 }}>
          <View style={styles.chartsSplit}>
            <View
              style={[
                styles.chartCard,
                {
                  flex: 1.4,
                  minWidth: 320,
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  {t('Sales Trend Bar Chart', 'बिक्री बार चार्ट')}
                </Text>
                {activeBar && (
                  <Text
                    style={{
                      color: palette.blue,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {activeBar.label} ({activeBar.bills} {t('bills', 'बिल')}):{' '}
                    {formatInr(activeBar.salesPaise)}
                  </Text>
                )}
              </View>

              {chartBars.length === 0 ? (
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t(
                    'No sales in selected period.',
                    'चुनी गई अवधि में बिक्री नहीं है।'
                  )}
                </Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <Svg width={svgW} height={166}>
                    <Line
                      x1={10}
                      y1={132}
                      x2={svgW - 10}
                      y2={132}
                      stroke={palette.border}
                      strokeWidth={1}
                    />
                    {chartBars.map((b, idx) => {
                      const h = Math.max(
                        6,
                        Math.round((b.salesPaise / maxBarVal) * 106)
                      );
                      const x = 16 + idx * (barW + barGap);
                      const y = 132 - h;
                      const active =
                        selectedIdx === idx ||
                        (selectedIdx === null && idx === chartBars.length - 1);
                      return (
                        <React.Fragment key={`${b.label}-${idx}`}>
                          <Rect
                            x={x}
                            y={y}
                            width={barW}
                            height={h}
                            rx={6}
                            fill={active ? palette.blue : palette.blueSoft}
                            onPress={() => setSelectedIdx(idx)}
                          />
                          <SvgText
                            x={x + barW / 2}
                            y={148}
                            fontSize="10.5"
                            fill={palette.muted}
                            textAnchor="middle"
                          >
                            {b.label}
                          </SvgText>
                        </React.Fragment>
                      );
                    })}
                  </Svg>
                </ScrollView>
              )}
            </View>

            <View
              style={[
                styles.chartCard,
                {
                  flex: 1,
                  minWidth: 280,
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('Paid vs Due Pie Chart', 'जमा vs बकाया पाई चार्ट')}
              </Text>
              <SimplePieChart
                palette={palette}
                slices={[
                  {
                    label: t('Paid', 'जमा'),
                    value: Math.round(metrics.paidPaise / 100),
                    amountLabel: formatInr(metrics.paidPaise),
                    color: palette.green,
                  },
                  {
                    label: t('Due', 'बकाया'),
                    value: Math.round(metrics.duePaise / 100),
                    amountLabel: formatInr(metrics.duePaise),
                    color: palette.red,
                  },
                ]}
              />
            </View>
          </View>

          <View
            style={[
              styles.chartCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('Financial Summary', 'वित्तीय सारांश')}
            </Text>
            <View style={styles.summaryRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Total Sales', 'कुल बिक्री')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {formatInr(metrics.salesPaise)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Product Cost (COGS)', 'सामान की लागत')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {formatInr(metrics.costPaise)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Purchases Recorded', 'दर्ज खरीद')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.blue }]}>
                {formatInr(metrics.purchasesPaise)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {t('Gross Profit', 'सकल मुनाफा')}
              </Text>
              <Text
                style={{
                  color: metrics.grossProfitPaise >= 0 ? palette.green : palette.red,
                  fontSize: 15,
                  fontWeight: '700',
                }}
              >
                {formatInr(metrics.grossProfitPaise)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* ================= TAB 2: SALES & DUES ================= */}
      {activeTab === 'sales_dues' && (
        <View style={{ gap: 14 }}>
          <View style={styles.chartsSplit}>
            <View
              style={[
                styles.chartCard,
                {
                  flex: 1,
                  minWidth: 280,
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('UPI vs Cash Collection', 'UPI vs कैश संग्रह')}
              </Text>
              <SimplePieChart
                palette={palette}
                slices={[
                  {
                    label: 'UPI',
                    value: Math.round(metrics.upiPaise / 100),
                    amountLabel: formatInr(metrics.upiPaise),
                    color: palette.blue,
                  },
                  {
                    label: t('Cash', 'कैश'),
                    value: Math.round(metrics.cashPaise / 100),
                    amountLabel: formatInr(metrics.cashPaise),
                    color: palette.green,
                  },
                ]}
              />
            </View>

            <View
              style={[
                styles.chartCard,
                {
                  flex: 1.3,
                  minWidth: 300,
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('Customer Totals & Dues', 'ग्राहक कुल व बकाया')} (
                {metrics.topCustomers.length})
              </Text>
              {metrics.topCustomers.length === 0 ? (
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('No customer records in this period.', 'इस अवधि में ग्राहक रिकॉर्ड नहीं है।')}
                </Text>
              ) : (
                metrics.topCustomers.slice(0, 8).map((cu) => (
                  <View
                    key={`${cu.name}-${cu.phone}`}
                    style={styles.summaryRow}
                  >
                    <View>
                      <Text style={[styles.semiTxt, { color: palette.text }]}>
                        {cu.name}
                      </Text>
                      <Text style={[styles.captionTxt, { color: palette.muted }]}>
                        {cu.phone ? `${cu.phone} • ` : ''}
                        {cu.bills} {t('bills', 'बिल')}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text
                        style={{
                          color: palette.blue,
                          fontSize: 13.5,
                          fontWeight: '700',
                        }}
                      >
                        {formatInr(cu.totalPaise)}
                      </Text>
                      {cu.duePaise > 0 && (
                        <Text
                          style={{
                            color: palette.red,
                            fontSize: 11.5,
                            fontWeight: '700',
                          }}
                        >
                          {t('Due:', 'बाकी:')} {formatInr(cu.duePaise)}
                        </Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        </View>
      )}

      {/* ================= TAB 3: PRODUCT EARNINGS ================= */}
      {activeTab === 'earnings' && (
        <View
          style={[
            styles.chartCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowWrapBetween}>
            <View style={styles.inlineGap8}>
              <Award size={16} color={palette.blue} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('Product-wise Earnings', 'प्रोडक्ट अनुसार कमाई')} (
                {productEarnings.length})
              </Text>
            </View>
            <TextInput
              style={[
                styles.searchBox,
                {
                  backgroundColor: palette.cardSub,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder={t(
                'Search product, brand or category...',
                'प्रोडक्ट, ब्रांड या कैटेगरी खोजें...'
              )}
              placeholderTextColor={palette.muted}
              value={searchText}
              onChangeText={setSearchText}
            />
          </View>

          {productEarnings.map((p, idx) => (
            <View
              key={p.key}
              style={[
                styles.earningRow,
                idx < productEarnings.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: palette.border,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {p.name}
                </Text>
                <Text style={[styles.captionTxt, { color: palette.muted }]}>
                  {p.brand} • {p.category} • {t('Sold:', 'बिका:')}{' '}
                  {p.soldQty} {p.unit} • {t('Stock:', 'स्टॉक:')} {p.currentStock}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Text
                  style={{
                    color: palette.blue,
                    fontSize: 13.5,
                    fontWeight: '700',
                  }}
                >
                  {t('Sales:', 'बिक्री:')} {formatInr(p.revenuePaise)}
                </Text>
                <Text
                  style={{
                    color: p.earningPaise >= 0 ? palette.green : palette.red,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {t('Profit:', 'मुनाफा:')} {formatInr(p.earningPaise)} ({p.marginPct}%)
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* ================= TAB 4: CATEGORY & STOCK ================= */}
      {activeTab === 'stock_cat' && (
        <View style={styles.chartsSplit}>
          <View
            style={[
              styles.chartCard,
              {
                flex: 1.2,
                minWidth: 280,
                backgroundColor: palette.card,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.inlineGap8}>
              <Layers size={16} color={palette.blue} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('Category Sales & Profit', 'कैटेगरी बिक्री व मुनाफा')}
              </Text>
            </View>
            {metrics.categoriesBreakdown.length === 0 ? (
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('No category sales yet.', 'अभी कोई कैटेगरी बिक्री नहीं है।')}
              </Text>
            ) : (
              metrics.categoriesBreakdown.map((c) => (
                <View key={c.category} style={styles.summaryRow}>
                  <View>
                    <Text style={[styles.semiTxt, { color: palette.text }]}>
                      {c.category}
                    </Text>
                    <Text style={[styles.captionTxt, { color: palette.muted }]}>
                      {c.bills} {t('bills', 'बिल')}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        color: palette.blue,
                        fontSize: 13.5,
                        fontWeight: '700',
                      }}
                    >
                      {formatInr(c.revenuePaise)}
                    </Text>
                    <Text
                      style={{
                        color: c.earningPaise >= 0 ? palette.green : palette.red,
                        fontSize: 11.5,
                        fontWeight: '700',
                      }}
                    >
                      {t('Profit:', 'मुनाफा:')} {formatInr(c.earningPaise)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>

          <View
            style={[
              styles.chartCard,
              {
                flex: 1,
                minWidth: 260,
                backgroundColor: palette.card,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.inlineGap8}>
              <Package size={16} color={palette.green} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('Stock Health', 'स्टॉक स्थिति')}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Active Products', 'कुल प्रोडक्ट्स')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {stockSummary.totalProducts}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Total Units in Stock', 'कुल स्टॉक यूनिट')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.blue }]}>
                {stockSummary.totalUnits}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Stock Cost Value', 'स्टॉक लागत मूल्य')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.green }]}>
                {formatInr(stockSummary.totalValuePaise)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Low / Out of Stock', 'कम / खत्म स्टॉक')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.orange }]}>
                {stockSummary.lowStock} / {stockSummary.outOfStock}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { gap: 14 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  rowWrapBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  inlineGap6: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  inlineGap8: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },

  noticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },

  topBarCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  filterChip: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateField: {
    height: 32,
    width: 120,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    fontSize: 11.5,
  },
  actionChip: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionTxt: { fontSize: 12, fontWeight: '700' },
  modeTab: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiBox: {
    flex: 1,
    minWidth: 195,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 5,
  },
  kpiVal: { fontSize: 20, fontWeight: '700' },
  semiTxt: { fontSize: 13.5, fontWeight: '700' },
  mutedTxt: { fontSize: 12.5, fontWeight: '500' },
  captionTxt: { fontSize: 11.5, fontWeight: '500' },

  chartsSplit: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  chartCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },

  pieWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
  },
  emptyPieBox: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendCol: { gap: 8, flex: 1, minWidth: 130 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendTxt: { fontSize: 12.5, fontWeight: '600' },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    gap: 10,
  },
  searchBox: {
    width: 225,
    height: 35,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12.5,
  },
  earningRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
});