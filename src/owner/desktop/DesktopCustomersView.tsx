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

type TimeRangeFilter = 'all' | 'today' | 'week' | 'month' | 'year' | 'custom_date';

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
  paymentMode: string;
  dateStr: string;
  dateObj: Date | null;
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
  if (s.includes('wir') || s.includes('switch') || s.includes('mcb') || s.includes('socket')) {
    return 'wiring';
  }
  if (s.includes('light') || s.includes('led') || s.includes('bulb') || s.includes('panel')) {
    return 'lighting';
  }
  if (s.includes('app') || s.includes('fan') || s.includes('geyser') || s.includes('cooler') || s.includes('iron')) {
    return 'appliances';
  }
  return 'other';
};

const categoryLabelFromKey = (key: string, fallbackRaw?: string): string => {
  if (key === 'wiring') return 'Wiring & Accessories';
  if (key === 'lighting') return 'Lighting Items';
  if (key === 'appliances') return 'Electrical Appliances';
  return fallbackRaw && fallbackRaw.trim() ? fallbackRaw.trim() : 'Other Electrical Items';
};

const buildReceiptText = (row: PurchaseLookupRow): string => {
  const lines = [
    `*AJIT ENTERPRISES*`,
    `Bill ID: ${row.billId}`,
    `Date: ${row.dateStr || '-'}`,
    `Customer: ${row.customerName || 'Walk-in'}${row.customerPhone ? ` (${row.customerPhone})` : ''}`,
    `Item: ${row.productName} (${row.categoryLabel})`,
    `Qty: ${row.qty} ${row.unit}`,
    `Total: ${formatInr(row.totalPaise)}`,
    `Paid: ${formatInr(row.paidPaise)}${row.duePaise > 0 ? ` | Due: ${formatInr(row.duePaise)}` : ' | Paid in Full'}`,
  ];
  return lines.join('\n');
};

export const DesktopCustomersView: React.FC<{
  palette: CustomersPalette;
}> = ({ palette }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const { bills, items, customers, printBillReceipt, shareBillWhatsapp } = invCtx || {};

  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeCustomers: any[] = Array.isArray(customers) ? customers : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('all');
  const [specificDate, setSpecificDate] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    if (!statusNotice) return;
    const timer = setTimeout(() => setStatusNotice(''), 2800);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  // Lookup maps from products & customers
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

  // Normalize all purchase/bill entries
  const purchaseRows = useMemo((): PurchaseLookupRow[] => {
    const list: PurchaseLookupRow[] = [];

    for (let i = 0; i < safeBills.length; i++) {
      const b = safeBills[i];
      if (!b) continue;
      const st = String(b.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'refunded') continue;

      const linkedProd =
        (b.productId && itemMetaMap.byId[String(b.productId)]) ||
        (b.productName && itemMetaMap.byName[String(b.productName).trim().toLowerCase()]) ||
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

      const dt = parseDateSafe(b.billDate || b.createdAt || b.date);
      const dateStr = dt ? toIsoDay(dt) : String(b.billDate || b.date || '').slice(0, 10);

      const totalPaise = Math.max(0, Number(b.totalPaise || 0));
      const paidPaise = Math.max(
        0,
        Number(b.paidPaise !== undefined ? b.paidPaise : totalPaise)
      );
      const duePaise = Math.max(0, totalPaise - paidPaise);

      const billIdStr = String(b.billNo || b.invoiceNo || b.id || `BILL-${i + 1}`);
      const custNameStr = String(
        b.customerName || linkedCust?.name || t('Walk-in Customer', 'ग्राहक')
      ).trim();
      const custPhoneStr = phoneDigits || cleanPhone(linkedCust?.phone);
      const custAddrStr = String(
        b.customerAddress || linkedCust?.address || ''
      ).trim();

      list.push({
        id: String(b.id || `${billIdStr}-${i}`),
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
        paymentMode: String(b.paymentMode || 'UPI'),
        dateStr,
        dateObj: dt,
        rawBill: b,
      });
    }

    return list.sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  }, [safeBills, itemMetaMap, customerMetaMap, t]);

  const now = useMemo(() => new Date(), []);

  // Apply Search (Bill ID, Customer Name, Phone, Item) + Time Range + Category
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 7
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    return purchaseRows.filter((row) => {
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
        const itemMatch = row.productName.toLowerCase().includes(q);
        const phoneMatch =
          row.customerPhone.includes(q) ||
          (qDigits.length > 0 && row.customerPhone.includes(qDigits));
        if (!billMatch && !nameMatch && !itemMatch && !phoneMatch) {
          return false;
        }
      }

      return true;
    });
  }, [purchaseRows, categoryFilter, timeRange, specificDate, searchQuery, now]);

  const totals = useMemo(() => {
    const totalAmountPaise = filteredRows.reduce((s, r) => s + r.totalPaise, 0);
    const totalQty = filteredRows.reduce((s, r) => s + r.qty, 0);
    return {
      count: filteredRows.length,
      totalAmountPaise,
      totalQty,
    };
  }, [filteredRows]);

  const handleResetAll = () => {
    setSearchQuery('');
    setTimeRange('all');
    setSpecificDate('');
    setCategoryFilter('all');
  };

  const handlePrintBill = (row: PurchaseLookupRow) => {
    if (typeof printBillReceipt === 'function') {
      printBillReceipt(row.rawBill);
      setStatusNotice(`${t('Printed', 'प्रिंट भेजा गया')}: ${row.billId}`);
      return;
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
      setStatusNotice(`${t('Print dialog opened', 'प्रिंट खोला गया')}: ${row.billId}`);
      return;
    }
    setStatusNotice(`${t('Bill ready', 'बिल तैयार')}: ${row.billId}`);
  };

  const handleSendWhatsapp = (row: PurchaseLookupRow) => {
    if (typeof shareBillWhatsapp === 'function') {
      shareBillWhatsapp(row.rawBill);
      setStatusNotice(`${t('WhatsApp opened', 'व्हाट्सएप खोला गया')}: ${row.billId}`);
      return;
    }
    const textEncoded = encodeURIComponent(buildReceiptText(row));
    const url = row.customerPhone
      ? `https://wa.me/91${row.customerPhone}?text=${textEncoded}`
      : `https://wa.me/?text=${textEncoded}`;
    Linking.openURL(url);
    setStatusNotice(`${t('WhatsApp opened', 'व्हाट्सएप खोला गया')}: ${row.billId}`);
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
          <Text style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}>
            {statusNotice}
          </Text>
        </View>
      )}

      {/* Search by Bill ID / Customer / Item + Period & Category Filters */}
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
                'Search Bill ID, customer name, phone or item...',
                'Bill ID, ग्राहक का नाम, फ़ोन या सामान खोजें...'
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
              {totals.count} {t('bills', 'बिल')} • {totals.totalQty} {t('qty', 'मात्रा')} •{' '}
              <Text style={{ color: palette.blue, fontWeight: '700' }}>
                {formatInr(totals.totalAmountPaise)}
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
              <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '600' }}>
                {t('Reset', 'रीसेट')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Time Period Filter: Date / Week / Month / Year */}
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

      {/* Purchase & Bill Lookup List with Print + WhatsApp Actions */}
      {filteredRows.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <ReceiptText size={28} color={palette.muted} />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            {t('No matching bills or purchases found', 'कोई बिल या खरीद रिकॉर्ड नहीं मिला')}
          </Text>
          <Text style={[styles.mutedTxt, { color: palette.muted }]}>
            {t(
              'Try changing the date, week, month, year, category, or Bill ID search.',
              'अवधि, कैटेगरी या Bill ID बदलकर खोजें।'
            )}
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filteredRows.map((row) => (
            <View
              key={row.id}
              style={[
                styles.recordCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.recordLeft}>
                <View style={styles.inlineGap8}>
                  <View
                    style={[
                      styles.billTag,
                      { backgroundColor: palette.blueTint, borderColor: palette.blue },
                    ]}
                  >
                    <Text style={{ color: palette.blue, fontSize: 11.5, fontWeight: '700' }}>
                      {row.billId}
                    </Text>
                  </View>

                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {row.customerName}
                  </Text>

                  {!!row.customerPhone && (
                    <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                      • {row.customerPhone}
                    </Text>
                  )}
                </View>

                <Text style={[styles.itemLine, { color: palette.text }]}>
                  {row.productName}{' '}
                  <Text style={{ color: palette.muted, fontWeight: '500' }}>
                    ({row.categoryLabel}) • {t('Qty:', 'मात्रा:')} {row.qty} {row.unit}
                  </Text>
                </Text>

                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Date:', 'तारीख:')} {row.dateStr || '-'} • {row.paymentMode}
                </Text>
              </View>

              <View style={styles.recordRight}>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Text style={{ color: palette.blue, fontSize: 15.5, fontWeight: '700' }}>
                    {formatInr(row.totalPaise)}
                  </Text>
                  {row.duePaise > 0 ? (
                    <Text style={{ color: palette.red, fontSize: 11.5, fontWeight: '700' }}>
                      {t('Due:', 'बाकी:')} {formatInr(row.duePaise)}
                    </Text>
                  ) : (
                    <Text style={{ color: palette.green, fontSize: 11.5, fontWeight: '700' }}>
                      {t('Paid', 'चुकाया')}
                    </Text>
                  )}
                </View>

                <View style={styles.actionBtnsRow}>
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      { backgroundColor: palette.cardSub, borderColor: palette.border },
                    ]}
                    onPress={() => handlePrintBill(row)}
                  >
                    <Printer size={14} color={palette.text} />
                    <Text style={[styles.actionBtnTxt, { color: palette.text }]}>
                      {t('Print', 'प्रिंट')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      { backgroundColor: palette.greenTint, borderColor: palette.green },
                    ]}
                    onPress={() => handleSendWhatsapp(row)}
                  >
                    <MessageCircle size={14} color={palette.green} />
                    <Text style={[styles.actionBtnTxt, { color: palette.green }]}>
                      WhatsApp
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rootStack: {
    gap: 16,
  },
  inlineGap6: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineGap8: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  semiTxt: {
    fontSize: 14,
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

  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  recordLeft: {
    flex: 1,
    minWidth: 260,
    gap: 5,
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