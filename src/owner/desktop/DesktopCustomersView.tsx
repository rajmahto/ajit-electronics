import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Linking,
  Platform,
} from 'react-native';
import {
  Search,
  Printer,
  MessageCircle,
  RotateCcw,
  ReceiptText,
  Calendar,
  Layers,
  Check,
  X,
  MapPin,
  Phone,
  CheckCircle2,
  Clock,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';

export interface CustomersPalette {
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

type TimeRangeFilter =
  | 'all'
  | 'today'
  | 'week'
  | 'month'
  | 'year'
  | 'custom_date';

type PaymentPlanFilter = 'all' | 'full' | 'partial';

interface PaymentHistoryLog {
  id: string;
  date: string;
  amountPaise: number;
  mode: string;
  note: string;
}

interface PurchaseLookupRow {
  id: string;
  billId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  productName: string;
  categoryKey: string;
  categoryLabel: string;
  qty: number;
  unit: string;
  totalPaise: number;
  paidPaise: number;
  duePaise: number;
  isPartialRecord: boolean;
  paymentMode: string;
  dateStr: string;
  dateObj: Date | null;
  paymentHistory: PaymentHistoryLog[];
  rawBill: any;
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

const cleanPhone = (raw: any): string => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
};

const normalizeCategoryKey = (raw: any): string => {
  const s = String(raw || '').trim().toLowerCase();
  if (
    s.includes('wir') ||
    s.includes('switch') ||
    s.includes('mcb') ||
    s.includes('socket')
  ) {
    return 'wiring';
  }
  if (
    s.includes('light') ||
    s.includes('led') ||
    s.includes('bulb') ||
    s.includes('panel')
  ) {
    return 'lighting';
  }
  if (
    s.includes('app') ||
    s.includes('fan') ||
    s.includes('geyser') ||
    s.includes('cooler') ||
    s.includes('iron')
  ) {
    return 'appliances';
  }
  return 'other';
};

const categoryLabelFromKey = (key: string, fallbackRaw?: string): string => {
  if (key === 'wiring') return 'Wiring & Accessories';
  if (key === 'lighting') return 'Lighting Items';
  if (key === 'appliances') return 'Electrical Appliances';
  return fallbackRaw && fallbackRaw.trim()
    ? fallbackRaw.trim()
    : 'Other Electrical Items';
};

const buildReceiptText = (row: PurchaseLookupRow): string => {
  const lines = [
    `*AJIT ENTERPRISES*`,
    `Bill ID: ${row.billId}`,
    `Date: ${row.dateStr || '-'}`,
    `Customer: ${row.customerName || 'Walk-in'}${
      row.customerPhone ? ` (${row.customerPhone})` : ''
    }`,
    row.customerAddress ? `Address: ${row.customerAddress}` : '',
    `Payment Type: ${row.isPartialRecord ? 'Partial Payment' : 'Full Payment'}`,
    `Item: ${row.productName} (${row.categoryLabel})`,
    `Qty: ${row.qty} ${row.unit}`,
    `Total: ${formatInr(row.totalPaise)}`,
    `Paid: ${formatInr(row.paidPaise)}${
      row.duePaise > 0
        ? ` | Due: ${formatInr(row.duePaise)}`
        : ' | Paid in Full'
    }`,
  ];
  return lines.filter(Boolean).join('\n');
};

export const DesktopCustomersView: React.FC<{
  palette: CustomersPalette;
}> = ({ palette }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const { bills, items, customers, printBillReceipt, shareBillWhatsapp } =
    invCtx || {};

  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeCustomers: any[] = Array.isArray(customers) ? customers : [];

  const todayIso = useMemo(() => toIsoDay(new Date()), []);
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<PaymentPlanFilter>('all');
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('all');
  const [specificDate, setSpecificDate] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusNotice, setStatusNotice] = useState('');

  const [extraPaymentsByRow, setExtraPaymentsByRow] = useState<
    Record<string, PaymentHistoryLog[]>
  >({});
  const [settleRowId, setSettleRowId] = useState<string | null>(null);
  const [settleAmountRs, setSettleAmountRs] = useState('');
  const [settleMode, setSettleMode] = useState<'UPI' | 'Cash'>('UPI');

  useEffect(() => {
    if (!statusNotice) return;
    const timer = setTimeout(() => setStatusNotice(''), 2800);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  const itemMetaMap = useMemo(() => {
    const byId: Record<string, any> = {};
    const byName: Record<string, any> = {};
    for (const it of safeItems) {
      if (it?.id) byId[String(it.id)] = it;
      if (it?.name) byName[String(it.name).trim().toLowerCase()] = it;
    }
    return { byId, byName };
  }, [safeItems]);

  const customerMetaMap = useMemo(() => {
    const byId: Record<string, any> = {};
    const byPhone: Record<string, any> = {};
    for (const c of safeCustomers) {
      if (c?.id) byId[String(c.id)] = c;
      const ph = cleanPhone(c?.phone);
      if (ph) byPhone[ph] = c;
    }
    return { byId, byPhone };
  }, [safeCustomers]);

  const purchaseRows = useMemo((): PurchaseLookupRow[] => {
    const list: PurchaseLookupRow[] = [];

    for (let i = 0; i < safeBills.length; i++) {
      const b = safeBills[i];
      if (!b) continue;
      const st = String(b.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'refunded') continue;

      const rowId = String(b.id || `bill-${i + 1}`);
      const linkedProd =
        (b.productId && itemMetaMap.byId[String(b.productId)]) ||
        (b.productName &&
          itemMetaMap.byName[String(b.productName).trim().toLowerCase()]) ||
        null;

      const phoneDigits = cleanPhone(b.customerPhone || b.phone);
      const linkedCust =
        (b.customerId && customerMetaMap.byId[String(b.customerId)]) ||
        (phoneDigits && customerMetaMap.byPhone[phoneDigits]) ||
        null;

      const rawCat =
        b.category ||
        linkedProd?.customCategory ||
        linkedProd?.category ||
        'other';
      const catKey = normalizeCategoryKey(rawCat);
      const catLabel = categoryLabelFromKey(
        catKey,
        linkedProd?.customCategory || b.category
      );

      const dt = parseDateSafe(
        b.billDate || b.purchasedDateLabel || b.createdAt || b.date
      );
      const dateStr = dt
        ? toIsoDay(dt)
        : String(b.billDate || b.purchasedDateLabel || b.date || '').slice(0, 10);

      const totalPaise = Math.max(0, Number(b.totalPaise || 0));
      const basePaidPaise = Math.max(
        0,
        Number(b.paidPaise !== undefined ? b.paidPaise : totalPaise)
      );

      const addedLogs = extraPaymentsByRow[rowId] || [];
      const addedPaidPaise = addedLogs.reduce(
        (sum, entry) => sum + Math.max(0, entry.amountPaise),
        0
      );

      const paidPaise = Math.min(totalPaise, basePaidPaise + addedPaidPaise);
      const duePaise = Math.max(0, totalPaise - paidPaise);

      const isPartialRecord =
        String(b.paymentType || '').toLowerCase() === 'partial' ||
        basePaidPaise < totalPaise ||
        addedLogs.length > 0;

      const initialLogs: PaymentHistoryLog[] = [];
      if (basePaidPaise > 0) {
        initialLogs.push({
          id: `init-${rowId}`,
          date: dateStr || todayIso,
          amountPaise: basePaidPaise,
          mode: String(b.paymentMode || 'UPI'),
          note: isPartialRecord
            ? t('Initial partial payment', 'शुरुआती आंशिक भुगतान')
            : t('Full bill payment', 'पूरा बिल भुगतान'),
        });
      } else {
        initialLogs.push({
          id: `init-zero-${rowId}`,
          date: dateStr || todayIso,
          amountPaise: 0,
          mode: String(b.paymentMode || 'UPI'),
          note: t('₹0 paid (partial/due)', '₹0 जमा (बकाया)'),
        });
      }

      const billIdStr = String(
        b.billNo || b.invoiceNo || b.id || `BILL-${i + 1}`
      );
      const custNameStr = String(
        b.customerName || linkedCust?.name || t('Walk-in Customer', 'ग्राहक')
      ).trim();
      const custPhoneStr = phoneDigits || cleanPhone(linkedCust?.phone);
      const custAddrStr = String(
        b.customerAddress || linkedCust?.address || ''
      ).trim();

      list.push({
        id: rowId,
        billId: billIdStr,
        customerName: custNameStr,
        customerPhone: custPhoneStr,
        customerAddress: custAddrStr,
        productName: String(
          b.productName || linkedProd?.name || t('Electrical Item', 'सामान')
        ),
        categoryKey: catKey,
        categoryLabel: catLabel,
        qty: Math.max(1, Number(b.qty || 1)),
        unit: String(b.unit || linkedProd?.unit || 'Piece'),
        totalPaise,
        paidPaise,
        duePaise,
        isPartialRecord,
        paymentMode: String(b.paymentMode || 'UPI'),
        dateStr,
        dateObj: dt,
        paymentHistory: [...addedLogs, ...initialLogs],
        rawBill: {
          ...b,
          paidPaise,
          duePaise,
        },
      });
    }

    return list.sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  }, [
    safeBills,
    itemMetaMap,
    customerMetaMap,
    extraPaymentsByRow,
    todayIso,
    t,
  ]);

  const now = useMemo(() => new Date(), []);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const startOfWeek = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 7
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    return purchaseRows.filter((row) => {
      if (planFilter === 'partial' && !row.isPartialRecord) return false;
      if (planFilter === 'full' && row.isPartialRecord) return false;

      if (categoryFilter !== 'all' && row.categoryKey !== categoryFilter) {
        return false;
      }

      if (timeRange === 'today') {
        if (!row.dateObj || row.dateObj < startOfToday) return false;
      } else if (timeRange === 'week') {
        if (!row.dateObj || row.dateObj < startOfWeek) return false;
      } else if (timeRange === 'month') {
        if (!row.dateObj || row.dateObj < startOfMonth) return false;
      } else if (timeRange === 'year') {
        if (!row.dateObj || row.dateObj < startOfYear) return false;
      } else if (timeRange === 'custom_date' && specificDate.trim()) {
        if (!row.dateStr.startsWith(specificDate.trim())) return false;
      }

      if (q) {
        const billMatch = row.billId.toLowerCase().includes(q);
        const nameMatch = row.customerName.toLowerCase().includes(q);
        const addrMatch = row.customerAddress.toLowerCase().includes(q);
        const itemMatch = row.productName.toLowerCase().includes(q);
        const phoneMatch =
          row.customerPhone.includes(q) ||
          (qDigits.length > 0 && row.customerPhone.includes(qDigits));
        if (!billMatch && !nameMatch && !addrMatch && !itemMatch && !phoneMatch) {
          return false;
        }
      }

      return true;
    });
  }, [
    purchaseRows,
    planFilter,
    categoryFilter,
    timeRange,
    specificDate,
    searchQuery,
    now,
  ]);

  const breakdownByPlan = useMemo(() => {
    const fullRows = purchaseRows.filter((r) => !r.isPartialRecord);
    const partialRows = purchaseRows.filter((r) => r.isPartialRecord);
    return {
      allCount: purchaseRows.length,
      fullCount: fullRows.length,
      fullPaidPaise: fullRows.reduce((s, r) => s + r.paidPaise, 0),
      partialCount: partialRows.length,
      partialDuePaise: partialRows.reduce((s, r) => s + r.duePaise, 0),
    };
  }, [purchaseRows]);

  const totals = useMemo(() => {
    const totalAmountPaise = filteredRows.reduce((s, r) => s + r.totalPaise, 0);
    const totalPaidPaise = filteredRows.reduce((s, r) => s + r.paidPaise, 0);
    const totalDuePaise = filteredRows.reduce((s, r) => s + r.duePaise, 0);
    const totalQty = filteredRows.reduce((s, r) => s + r.qty, 0);
    return {
      count: filteredRows.length,
      totalAmountPaise,
      totalPaidPaise,
      totalDuePaise,
      totalQty,
    };
  }, [filteredRows]);

  const handleResetAll = () => {
    setSearchQuery('');
    setPlanFilter('all');
    setTimeRange('all');
    setSpecificDate('');
    setCategoryFilter('all');
  };

  const handleRecordPartialPayment = (row: PurchaseLookupRow) => {
    const rs = Number(settleAmountRs);
    const maxRs = row.duePaise / 100;
    if (!Number.isFinite(rs) || rs <= 0 || rs > maxRs) {
      setStatusNotice(
        t(
          `Enter amount between ₹1 and ₹${maxRs.toLocaleString('en-IN')}.`,
          `₹1 से ₹${maxRs.toLocaleString('en-IN')} के बीच राशि दर्ज करें।`
        )
      );
      return;
    }

    const entry: PaymentHistoryLog = {
      id: `pay-${Date.now()}`,
      date: todayIso,
      amountPaise: Math.round(rs * 100),
      mode: settleMode,
      note:
        rs >= maxRs
          ? t('Final due cleared', 'बकाया पूरा जमा')
          : t('Partial payment received', 'आंशिक भुगतान प्राप्त'),
    };

    setExtraPaymentsByRow((prev) => ({
      ...prev,
      [row.id]: [entry, ...(prev[row.id] || [])],
    }));
    setSettleAmountRs('');
    setSettleRowId(null);
    setStatusNotice(
      t(
        `Recorded ${formatInr(entry.amountPaise)} for ${row.customerName}.`,
        `${row.customerName} के लिए ${formatInr(entry.amountPaise)} दर्ज हो गया।`
      )
    );
  };

  const handlePrintBill = (row: PurchaseLookupRow) => {
    if (typeof printBillReceipt === 'function') {
      printBillReceipt(row.rawBill);
      setStatusNotice(`${t('Printed', 'प्रिंट भेजा गया')}: ${row.billId}`);
      return;
    }
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.print === 'function'
    ) {
      window.print();
      setStatusNotice(
        `${t('Print dialog opened', 'प्रिंट खोला गया')}: ${row.billId}`
      );
      return;
    }
    setStatusNotice(`${t('Bill ready', 'बिल तैयार')}: ${row.billId}`);
  };

  const handleSendWhatsapp = (row: PurchaseLookupRow) => {
    if (typeof shareBillWhatsapp === 'function') {
      shareBillWhatsapp(row.rawBill);
      setStatusNotice(
        `${t('WhatsApp opened', 'व्हाट्सएप खोला गया')}: ${row.billId}`
      );
      return;
    }
    const textEncoded = encodeURIComponent(buildReceiptText(row));
    const url = row.customerPhone
      ? `https://wa.me/91${row.customerPhone}?text=${textEncoded}`
      : `https://wa.me/?text=${textEncoded}`;
    Linking.openURL(url);
    setStatusNotice(
      `${t('WhatsApp opened', 'व्हाट्सएप खोला गया')}: ${row.billId}`
    );
  };

  return (
    <View style={styles.rootStack}>
      {!!statusNotice && (
        <View
          style={[
            styles.noticeBanner,
            { backgroundColor: palette.greenTint, borderColor: palette.green },
          ]}
        >
          <Check size={15} color={palette.green} />
          <Text
            style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}
          >
            {statusNotice}
          </Text>
        </View>
      )}

      {/* Separated Summary Cards: All vs Full Payment vs Partial Payment */}
      <View style={styles.planCardsRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setPlanFilter('all')}
          style={[
            styles.planStatCard,
            {
              backgroundColor: palette.card,
              borderColor: planFilter === 'all' ? palette.blue : palette.border,
              borderWidth: planFilter === 'all' ? 2 : 1,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.mutedTxt, { color: palette.muted, fontWeight: '700' }]}>
              {t('All Customers', 'सभी ग्राहक')}
            </Text>
            <ReceiptText size={16} color={palette.blue} />
          </View>
          <Text style={[styles.planBigVal, { color: palette.text }]}>
            {breakdownByPlan.allCount} {t('Bills', 'बिल')}
          </Text>
          <Text style={[styles.captionText, { color: palette.muted }]}>
            {t('Total Paid:', 'कुल जमा:')} {formatInr(totals.totalPaidPaise)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setPlanFilter('full')}
          style={[
            styles.planStatCard,
            {
              backgroundColor: palette.card,
              borderColor: planFilter === 'full' ? palette.green : palette.border,
              borderWidth: planFilter === 'full' ? 2 : 1,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.mutedTxt, { color: palette.green, fontWeight: '700' }]}>
              {t('Full Payment Customers', 'पूरा भुगतान वाले ग्राहक')}
            </Text>
            <CheckCircle2 size={16} color={palette.green} />
          </View>
          <Text style={[styles.planBigVal, { color: palette.green }]}>
            {breakdownByPlan.fullCount} {t('Bills', 'बिल')}
          </Text>
          <Text style={[styles.captionText, { color: palette.muted }]}>
            {t('Collected:', 'प्राप्त राशि:')} {formatInr(breakdownByPlan.fullPaidPaise)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setPlanFilter('partial')}
          style={[
            styles.planStatCard,
            {
              backgroundColor: palette.card,
              borderColor: planFilter === 'partial' ? palette.orange : palette.border,
              borderWidth: planFilter === 'partial' ? 2 : 1,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.mutedTxt, { color: palette.orange, fontWeight: '700' }]}>
              {t('Partial Payment Customers', 'आंशिक भुगतान वाले ग्राहक')}
            </Text>
            <Clock size={16} color={palette.orange} />
          </View>
          <Text style={[styles.planBigVal, { color: palette.orange }]}>
            {breakdownByPlan.partialCount} {t('Bills', 'बिल')}
          </Text>
          <Text style={[styles.captionText, { color: palette.red, fontWeight: '700' }]}>
            {t('Pending Due:', 'कुल बकाया:')} {formatInr(breakdownByPlan.partialDuePaise)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search + Period & Category Filters */}
      <View
        style={[
          styles.filterCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.searchTopRow}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Search size={16} color={palette.muted} />
            <TextInput
              style={[styles.searchInput, { color: palette.text }]}
              placeholder={t(
                'Search Bill ID, customer name, phone, address or item...',
                'Bill ID, ग्राहक नाम, फ़ोन, पता या सामान खोजें...'
              )}
              placeholderTextColor={palette.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={14} color={palette.muted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.summaryStrip}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {totals.count} {t('bills', 'बिल')} • {totals.totalQty}{' '}
              {t('qty', 'मात्रा')} •{' '}
              <Text style={{ color: palette.blue, fontWeight: '700' }}>
                {formatInr(totals.totalAmountPaise)}
              </Text>{' '}
              •{' '}
              <Text style={{ color: palette.green, fontWeight: '700' }}>
                {t('Paid:', 'जमा:')} {formatInr(totals.totalPaidPaise)}
              </Text>{' '}
              •{' '}
              <Text style={{ color: palette.red, fontWeight: '700' }}>
                {t('Due:', 'बाकी:')} {formatInr(totals.totalDuePaise)}
              </Text>
            </Text>

            <TouchableOpacity
              style={[
                styles.resetBtn,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
              onPress={handleResetAll}
            >
              <RotateCcw size={13} color={palette.muted} />
              <Text
                style={{
                  color: palette.muted,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {t('Reset', 'रीसेट')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Time Period Filter */}
        <View style={styles.filterGroupRow}>
          <View style={styles.inlineGap6}>
            <Calendar size={14} color={palette.blue} />
            <Text style={[styles.filterGroupLbl, { color: palette.muted }]}>
              {t('Period:', 'अवधि:')}
            </Text>
          </View>

          {(
            [
              { id: 'all', label: t('All Time', 'सभी') },
              { id: 'today', label: t('Today', 'आज') },
              { id: 'week', label: t('This Week', 'इस हफ़्ते') },
              { id: 'month', label: t('This Month', 'इस महीने') },
              { id: 'year', label: t('This Year', 'इस साल') },
              { id: 'custom_date', label: t('Specific Date', 'तारीख चुनें') },
            ] as { id: TimeRangeFilter; label: string }[]
          ).map((p) => {
            const active = timeRange === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[
                  styles.chipBtn,
                  {
                    backgroundColor: active ? palette.blue : palette.cardSub,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => setTimeRange(p.id)}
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

          {timeRange === 'custom_date' && (
            <TextInput
              style={[
                styles.dateInput,
                {
                  backgroundColor: palette.cardSub,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={palette.muted}
              value={specificDate}
              onChangeText={setSpecificDate}
            />
          )}
        </View>

        {/* Category Filter */}
        <View style={styles.filterGroupRow}>
          <View style={styles.inlineGap6}>
            <Layers size={14} color={palette.blue} />
            <Text style={[styles.filterGroupLbl, { color: palette.muted }]}>
              {t('Category:', 'कैटेगरी:')}
            </Text>
          </View>

          {(
            [
              { id: 'all', label: t('All Categories', 'सभी कैटेगरी') },
              { id: 'wiring', label: 'Wiring & Accessories' },
              { id: 'lighting', label: 'Lighting Items' },
              { id: 'appliances', label: 'Electrical Appliances' },
              { id: 'other', label: 'Other Electrical Items' },
            ] as const
          ).map((c) => {
            const active = categoryFilter === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.chipBtn,
                  {
                    backgroundColor: active ? palette.blueTint : palette.cardSub,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => setCategoryFilter(c.id)}
              >
                <Text
                  style={{
                    color: active ? palette.blue : palette.text,
                    fontSize: 12,
                    fontWeight: active ? '700' : '600',
                  }}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Customer Cards with Clear Full vs Partial Details */}
      {filteredRows.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <ReceiptText size={28} color={palette.muted} />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            {t(
              'No matching bills or purchases found',
              'कोई बिल या खरीद रिकॉर्ड नहीं मिला'
            )}
          </Text>
          <Text style={[styles.mutedTxt, { color: palette.muted }]}>
            {t(
              'Try changing the payment type, period, category, or search query.',
              'भुगतान प्रकार, अवधि, कैटेगरी या खोज बदलकर देखें।'
            )}
          </Text>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {filteredRows.map((row) => {
            const isSettling = settleRowId === row.id;
            return (
              <View
                key={row.id}
                style={[
                  styles.recordCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: row.isPartialRecord
                      ? palette.orange
                      : palette.border,
                  },
                ]}
              >
                <View style={styles.recordTopRow}>
                  <View style={styles.recordLeft}>
                    <View style={styles.inlineGap8}>
                      <View
                        style={[
                          styles.billTag,
                          {
                            backgroundColor: palette.blueTint,
                            borderColor: palette.blue,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: palette.blue,
                            fontSize: 11.5,
                            fontWeight: '700',
                          }}
                        >
                          {row.billId}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.billTag,
                          {
                            backgroundColor: row.isPartialRecord
                              ? 'rgba(217, 119, 6, 0.14)'
                              : palette.greenTint,
                            borderColor: row.isPartialRecord
                              ? palette.orange
                              : palette.green,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: row.isPartialRecord
                              ? palette.orange
                              : palette.green,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {row.isPartialRecord
                            ? t('Partial Payment', 'आंशिक भुगतान')
                            : t('Full Payment', 'पूरा भुगतान')}
                        </Text>
                      </View>

                      <Text style={[styles.semiTxt, { color: palette.text }]}>
                        {row.customerName}
                      </Text>
                    </View>

                    {/* Contact & Address Block */}
                    <View style={styles.contactStrip}>
                      {!!row.customerPhone && (
                        <View style={styles.inlineGap6}>
                          <Phone size={12} color={palette.blue} />
                          <Text
                            style={[styles.mutedTxt, { color: palette.text, fontWeight: '600' }]}
                          >
                            {row.customerPhone}
                          </Text>
                        </View>
                      )}
                      {!!row.customerAddress && (
                        <View style={styles.inlineGap6}>
                          <MapPin size={12} color={palette.muted} />
                          <Text
                            style={[styles.mutedTxt, { color: palette.muted }]}
                          >
                            {row.customerAddress}
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text style={[styles.itemLine, { color: palette.text }]}>
                      {row.productName}{' '}
                      <Text style={{ color: palette.muted, fontWeight: '500' }}>
                        ({row.categoryLabel}) • {t('Qty:', 'मात्रा:')} {row.qty}{' '}
                        {row.unit}
                      </Text>
                    </Text>

                    <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                      {t('Date:', 'तारीख:')} {row.dateStr || '-'} •{' '}
                      {row.paymentMode} • {t('Paid:', 'जमा:')}{' '}
                      <Text style={{ color: palette.green, fontWeight: '700' }}>
                        {formatInr(row.paidPaise)}
                      </Text>
                    </Text>
                  </View>

                  <View style={styles.recordRight}>
                    <View style={{ alignItems: 'flex-end', gap: 2 }}>
                      <Text
                        style={{
                          color: palette.blue,
                          fontSize: 16,
                          fontWeight: '700',
                        }}
                      >
                        {formatInr(row.totalPaise)}
                      </Text>
                      {row.isPartialRecord || row.duePaise > 0 ? (
                        <Text
                          style={{
                            color: row.duePaise > 0 ? palette.red : palette.green,
                            fontSize: 12,
                            fontWeight: '700',
                          }}
                        >
                          {row.duePaise > 0
                            ? `${t('Balance Due:', 'बकाया:')} ${formatInr(row.duePaise)}`
                            : t('Partial Settled', 'आंशिक बकाया पूरा')}
                        </Text>
                      ) : (
                        <Text
                          style={{
                            color: palette.green,
                            fontSize: 12,
                            fontWeight: '700',
                          }}
                        >
                          {t('Paid in Full', 'पूरा जमा')}
                        </Text>
                      )}
                    </View>

                    <View style={styles.actionBtnsRow}>
                      {row.duePaise > 0 && (
                        <TouchableOpacity
                          style={[
                            styles.actionBtn,
                            {
                              backgroundColor: palette.blueTint,
                              borderColor: palette.blue,
                            },
                          ]}
                          onPress={() => {
                            if (isSettling) {
                              setSettleRowId(null);
                            } else {
                              setSettleRowId(row.id);
                              setSettleAmountRs(
                                String(Math.round(row.duePaise / 100))
                              );
                            }
                          }}
                        >
                          <Text
                            style={[
                              styles.actionBtnTxt,
                              { color: palette.blue },
                            ]}
                          >
                            {t('Pay Due', 'बाकी जमा')}
                          </Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: palette.cardSub,
                            borderColor: palette.border,
                          },
                        ]}
                        onPress={() => handlePrintBill(row)}
                      >
                        <Printer size={14} color={palette.text} />
                        <Text
                          style={[styles.actionBtnTxt, { color: palette.text }]}
                        >
                          {t('Print', 'प्रिंट')}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: palette.greenTint,
                            borderColor: palette.green,
                          },
                        ]}
                        onPress={() => handleSendWhatsapp(row)}
                      >
                        <MessageCircle size={14} color={palette.green} />
                        <Text
                          style={[styles.actionBtnTxt, { color: palette.green }]}
                        >
                          WhatsApp
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Partial Due Settlement Box */}
                {isSettling && row.duePaise > 0 && (
                  <View
                    style={[
                      styles.settleBox,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.mutedTxt,
                        { color: palette.text, fontWeight: '700' },
                      ]}
                    >
                      {t(
                        'Record Partial / Due Payment',
                        'आंशिक / बकाया भुगतान दर्ज करें'
                      )}{' '}
                      ({t('Max:', 'अधिकतम:')} {formatInr(row.duePaise)})
                    </Text>

                    <View style={styles.inlineGap8}>
                      <TextInput
                        style={[
                          styles.settleInput,
                          {
                            backgroundColor: palette.card,
                            borderColor: palette.border,
                            color: palette.text,
                          },
                        ]}
                        keyboardType="numeric"
                        placeholder="₹"
                        placeholderTextColor={palette.muted}
                        value={settleAmountRs}
                        onChangeText={setSettleAmountRs}
                      />

                      {(['UPI', 'Cash'] as const).map((md) => (
                        <TouchableOpacity
                          key={md}
                          style={[
                            styles.chipBtn,
                            {
                              backgroundColor:
                                settleMode === md ? palette.blue : palette.card,
                              borderColor:
                                settleMode === md ? palette.blue : palette.border,
                            },
                          ]}
                          onPress={() => setSettleMode(md)}
                        >
                          <Text
                            style={{
                              color: settleMode === md ? '#FFFFFF' : palette.text,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            {md}
                          </Text>
                        </TouchableOpacity>
                      ))}

                      <TouchableOpacity
                        style={[
                          styles.actionBtn,
                          {
                            backgroundColor: palette.green,
                            borderColor: palette.green,
                          },
                        ]}
                        onPress={() => handleRecordPartialPayment(row)}
                      >
                        <Check size={14} color="#FFFFFF" />
                        <Text style={[styles.actionBtnTxt, { color: '#FFFFFF' }]}>
                          {t('Save Payment', 'सेव करें')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Payment History Log */}
                {row.paymentHistory.length > 0 && (
                  <View
                    style={[
                      styles.historyStrip,
                      { borderTopColor: palette.border },
                    ]}
                  >
                    <Text
                      style={[
                        styles.captionText,
                        { color: palette.muted, fontWeight: '700' },
                      ]}
                    >
                      {t('Payment History:', 'भुगतान इतिहास:')}
                    </Text>
                    {row.paymentHistory.map((ph) => (
                      <Text
                        key={ph.id}
                        style={[styles.captionText, { color: palette.muted }]}
                      >
                        • {ph.date}: {formatInr(ph.amountPaise)} ({ph.mode}) —{' '}
                        {ph.note}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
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
    gap: 8,
  },
  inlineGap6: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inlineGap8: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  contactStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  semiTxt: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  itemLine: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  mutedTxt: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  captionText: {
    fontSize: 11.5,
    fontWeight: '500',
  },

  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },

  planCardsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  planStatCard: {
    flex: 1,
    minWidth: 210,
    padding: 15,
    borderRadius: 14,
    gap: 5,
  },
  planBigVal: {
    fontSize: 19,
    fontWeight: '800',
  },

  filterCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  searchTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  searchBox: {
    flex: 1,
    minWidth: 260,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    height: '100%',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  resetBtn: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  filterGroupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterGroupLbl: {
    fontSize: 12,
    fontWeight: '600',
  },
  chipBtn: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateInput: {
    height: 34,
    width: 135,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12,
  },

  recordCard: {
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  recordLeft: {
    flex: 1,
    minWidth: 260,
    gap: 6,
  },
  recordRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  billTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  actionBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtnTxt: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  settleBox: {
    padding: 12,
    borderRadius: 11,
    borderWidth: 1,
    gap: 8,
  },
  settleInput: {
    width: 120,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: '700',
  },
  historyStrip: {
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 3,
  },

  emptyCard: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
});