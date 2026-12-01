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
import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';
import {
  TrendingUp,
  Wallet,
  ShoppingCart,
  Receipt,
  Printer,
  FileSpreadsheet,
  FileText,
  Check,
  Calendar,
  Package,
  Award,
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

type DatePreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

type AnalyticsTab =
  | 'overview'
  | 'sales'
  | 'profit'
  | 'purchases'
  | 'inventory'
  | 'customers'
  | 'repairs'
  | 'warranty';

type Granularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface ProductEarningRow {
  key: string;
  productId?: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  currentStock: number;
  sellPricePaise: number;
  costPricePaise: number;
  soldQty: number;
  revenuePaise: number;
  cogsPaise: number;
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

const getRepairChargePaise = (r: any): number => {
  if (typeof r?.chargePaise === 'number') return Math.max(0, r.chargePaise);
  if (typeof r?.totalPaise === 'number') return Math.max(0, r.totalPaise);
  const rs = Number(r?.chargeRupees ?? r?.estimatedCost ?? r?.charge ?? 0);
  return Number.isFinite(rs) && rs > 0 ? Math.round(rs * 100) : 0;
};

const getRepairExpensePaise = (r: any): number => {
  if (typeof r?.expensePaise === 'number') return Math.max(0, r.expensePaise);
  const rs = Number(r?.expenseRupees ?? r?.partCost ?? r?.cost ?? 0);
  return Number.isFinite(rs) && rs > 0 ? Math.round(rs * 100) : 0;
};

export const DesktopAnalysisView: React.FC<{
  palette: AnalysisPalette;
  shopName?: string;
}> = ({ palette, shopName = 'AJIT ENTERPRISES' }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const {
    items,
    bills,
    purchases,
    repairs,
    customers,
    isWarrantyExpired,
  } = invCtx || {};

  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const safePurchases: any[] = Array.isArray(purchases) ? purchases : [];
  const safeRepairs: any[] = Array.isArray(repairs) ? repairs : [];
  const safeCustomers: any[] = Array.isArray(customers) ? customers : [];

  const [preset, setPreset] = useState<DatePreset>('this_month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [granularity, setGranularity] = useState<Granularity>('daily');
  const [selectedBucketIdx, setSelectedBucketIdx] = useState<number | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [exportNotice, setExportNotice] = useState('');

  useEffect(() => {
    if (!exportNotice) return;
    const tm = setTimeout(() => setExportNotice(''), 2800);
    return () => clearTimeout(tm);
  }, [exportNotice]);

  const now = useMemo(() => new Date(), []);

  const dateRange = useMemo(() => {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59
    );

    if (preset === 'today') {
      return {
        from: startOfToday,
        to: endOfToday,
        label: `${t('Today', 'आज')} (${toIsoDay(startOfToday)})`,
      };
    }
    if (preset === 'yesterday') {
      const yStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 1
      );
      const yEnd = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 1,
        23,
        59,
        59
      );
      return {
        from: yStart,
        to: yEnd,
        label: `${t('Yesterday', 'कल')} (${toIsoDay(yStart)})`,
      };
    }
    if (preset === '7d') {
      const s = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      return {
        from: s,
        to: endOfToday,
        label: `${t('Last 7 Days', 'पिछले 7 दिन')}`,
      };
    }
    if (preset === 'last_month') {
      const lmStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
      return {
        from: lmStart,
        to: lmEnd,
        label: `${t('Last Month', 'पिछला महीना')}`,
      };
    }
    if (preset === 'this_year') {
      const yStart = new Date(now.getFullYear(), 0, 1);
      return {
        from: yStart,
        to: endOfToday,
        label: `${t('This Year', 'इस साल')} (${now.getFullYear()})`,
      };
    }
    if (preset === 'custom') {
      const f = customFrom ? parseDateSafe(customFrom) : null;
      const tDt = customTo ? parseDateSafe(customTo) : null;
      const tEnd = tDt
        ? new Date(tDt.getFullYear(), tDt.getMonth(), tDt.getDate(), 23, 59, 59)
        : endOfToday;
      return {
        from: f,
        to: tEnd,
        label: `${customFrom || '...'} → ${customTo || toIsoDay(now)}`,
      };
    }

    const mStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      from: mStart,
      to: endOfToday,
      label: `${t('This Month', 'इस महीना')}`,
    };
  }, [preset, customFrom, customTo, now, t]);

  const inSelectedRange = (rawDate: any): boolean => {
    const dt = parseDateSafe(rawDate);
    if (!dt) return preset === 'this_month';
    if (dateRange.from && dt < dateRange.from) return false;
    if (dateRange.to && dt > dateRange.to) return false;
    return true;
  };

  // Product master lookup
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
      (b?.productName && catalogByName[String(b.productName).trim().toLowerCase()]) ||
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
      if (st === 'cancelled' || st === 'refunded' || st === 'returned') {
        return false;
      }
      return inSelectedRange(b.billDate || b.createdAt || b.date);
    });
  }, [safeBills, dateRange, preset]);

  const returnedBills = useMemo(() => {
    return safeBills.filter((b) => {
      if (!b) return false;
      const st = String(b.status || '').toLowerCase();
      if (st !== 'refunded' && st !== 'returned') return false;
      return inSelectedRange(b.billDate || b.createdAt || b.date);
    });
  }, [safeBills, dateRange, preset]);

  // All-products earning synced with catalog + selected period sales/COGS
  const allProductsEarnings = useMemo((): ProductEarningRow[] => {
    const map = new Map<string, ProductEarningRow>();

    for (const it of safeItems) {
      if (it?.archived) continue;
      const nameStr = String(it.name || '').trim() || 'Item';
      const key = nameStr.toLowerCase();
      map.set(key, {
        key,
        productId: String(it.id || ''),
        name: nameStr,
        brand: String(it.brand || 'Generic'),
        category: String(it.customCategory || it.category || 'Other'),
        unit: String(it.unit || 'Piece'),
        currentStock: Math.max(0, Number(it.currentStock || 0)),
        sellPricePaise: Math.max(0, Number(it.sellPricePaise || 0)),
        costPricePaise: Math.max(0, Number(it.costPricePaise || 0)),
        soldQty: 0,
        revenuePaise: 0,
        cogsPaise: 0,
        earningPaise: 0,
        marginPct: 0,
      });
    }

    for (const b of periodBills) {
      const nameStr = String(b.productName || 'Item').trim() || 'Item';
      const key = nameStr.toLowerCase();
      const qty = Math.max(1, Number(b.qty || 1));
      const revP = Math.max(0, Number(b.totalPaise || 0));
      const cogsP = getLineCostPaise(b);
      const linkedProd =
        (b.productId && catalogById[String(b.productId)]) ||
        catalogByName[key] ||
        null;

      if (!map.has(key)) {
        map.set(key, {
          key,
          productId: linkedProd?.id ? String(linkedProd.id) : undefined,
          name: nameStr,
          brand: String(b.brand || linkedProd?.brand || 'Generic'),
          category: String(b.category || linkedProd?.category || 'Other'),
          unit: String(b.unit || linkedProd?.unit || 'Piece'),
          currentStock: Math.max(0, Number(linkedProd?.currentStock || 0)),
          sellPricePaise: Math.max(
            0,
            Number(linkedProd?.sellPricePaise || Math.round(revP / qty))
          ),
          costPricePaise: Math.max(
            0,
            Number(linkedProd?.costPricePaise || Math.round(cogsP / qty))
          ),
          soldQty: 0,
          revenuePaise: 0,
          cogsPaise: 0,
          earningPaise: 0,
          marginPct: 0,
        });
      }

      const row = map.get(key)!;
      row.soldQty += qty;
      row.revenuePaise += revP;
      row.cogsPaise += cogsP;
    }

    return Array.from(map.values())
      .map((r) => {
        const earningPaise = r.revenuePaise - r.cogsPaise;
        const marginPct =
          r.revenuePaise > 0
            ? Math.round((earningPaise / r.revenuePaise) * 1000) / 10
            : 0;
        return { ...r, earningPaise, marginPct };
      })
      .sort((a, b) => b.revenuePaise - a.revenuePaise || a.name.localeCompare(b.name));
  }, [safeItems, periodBills, catalogById, catalogByName]);

  const salesMetrics = useMemo(() => {
    let grossSalesPaise = 0;
    let totalDiscountPaise = 0;
    let totalItemsSold = 0;
    let totalCogsPaise = 0;
    let paidPaise = 0;
    let partialPaise = 0;
    let unpaidPaise = 0;
    let upiPaise = 0;
    let cashPaise = 0;
    let otherPayPaise = 0;

    const byCategory: Record<string, { revenuePaise: number; earningPaise: number }> = {};
    const byBrand: Record<string, { revenuePaise: number; earningPaise: number }> = {};
    const byCustomer: Record<
      string,
      { name: string; phone: string; billsCount: number; totalPaise: number; duePaise: number }
    > = {};

    for (const b of periodBills) {
      const totalP = Math.max(0, Number(b.totalPaise || 0));
      const discP = Math.max(0, Number(b.discountPaise || 0));
      const qty = Math.max(1, Number(b.qty || 1));
      const lineCogs = getLineCostPaise(b);
      const lineEarn = totalP - lineCogs;
      const linePaid = Math.max(
        0,
        Number(b.paidPaise !== undefined ? b.paidPaise : totalP)
      );
      const lineDue = Math.max(0, totalP - linePaid);

      grossSalesPaise += totalP + discP;
      totalDiscountPaise += discP;
      totalItemsSold += qty;
      totalCogsPaise += lineCogs;

      if (lineDue <= 0) {
        paidPaise += totalP;
      } else if (linePaid > 0) {
        partialPaise += lineDue;
        paidPaise += linePaid;
      } else {
        unpaidPaise += lineDue;
      }

      const mode = String(b.paymentMode || 'UPI').toUpperCase();
      if (mode === 'CASH') cashPaise += linePaid;
      else if (mode === 'UPI') upiPaise += linePaid;
      else otherPayPaise += linePaid;

      const cat = String(b.category || 'Other').trim() || 'Other';
      if (!byCategory[cat]) byCategory[cat] = { revenuePaise: 0, earningPaise: 0 };
      byCategory[cat].revenuePaise += totalP;
      byCategory[cat].earningPaise += lineEarn;

      const br = String(b.brand || 'Generic').trim() || 'Generic';
      if (!byBrand[br]) byBrand[br] = { revenuePaise: 0, earningPaise: 0 };
      byBrand[br].revenuePaise += totalP;
      byBrand[br].earningPaise += lineEarn;

      const cPhone = cleanPhone(b.customerPhone);
      const cName = String(b.customerName || 'Walk-in').trim() || 'Walk-in';
      const cKey = cPhone || cName.toLowerCase();
      if (!byCustomer[cKey]) {
        byCustomer[cKey] = {
          name: cName,
          phone: cPhone,
          billsCount: 0,
          totalPaise: 0,
          duePaise: 0,
        };
      }
      byCustomer[cKey].billsCount += 1;
      byCustomer[cKey].totalPaise += totalP;
      byCustomer[cKey].duePaise += lineDue;
    }

    const returnsPaise = returnedBills.reduce(
      (s, b) => s + Math.max(0, Number(b.totalPaise || 0)),
      0
    );

    const netSalesPaise = Math.max(
      0,
      grossSalesPaise - totalDiscountPaise - returnsPaise
    );
    const grossProfitPaise = netSalesPaise - totalCogsPaise;
    const operatingExpensesPaise = 0;
    const netOperatingProfitPaise = grossProfitPaise - operatingExpensesPaise;
    const avgBillPaise =
      periodBills.length > 0 ? Math.round(netSalesPaise / periodBills.length) : 0;

    return {
      totalBills: periodBills.length,
      netSalesPaise,
      totalDiscountPaise,
      returnsPaise,
      totalItemsSold,
      totalCogsPaise,
      grossProfitPaise,
      operatingExpensesPaise,
      netOperatingProfitPaise,
      avgBillPaise,
      paidPaise,
      partialPaise,
      unpaidPaise,
      duePaise: partialPaise + unpaidPaise,
      upiPaise,
      cashPaise,
      otherPayPaise,
      categoriesList: Object.entries(byCategory)
        .map(([label, v]) => ({ label, ...v }))
        .sort((a, b) => b.revenuePaise - a.revenuePaise),
      brandsList: Object.entries(byBrand)
        .map(([label, v]) => ({ label, ...v }))
        .sort((a, b) => b.revenuePaise - a.revenuePaise),
      customersList: Object.values(byCustomer).sort(
        (a, b) => b.totalPaise - a.totalPaise
      ),
    };
  }, [periodBills, returnedBills, catalogById, catalogByName]);

  const purchaseMetrics = useMemo(() => {
    const filtered = safePurchases.filter((p) => {
      if (!p || p.status === 'Cancelled') return false;
      return inSelectedRange(p.purchaseDate || p.date || p.createdAt);
    });

    let totalPurchasesPaise = 0;
    let receivedValuePaise = 0;
    let paidPaise = 0;
    let pendingReceipts = 0;
    const bySupplier: Record<string, { name: string; totalPaise: number; duePaise: number }> = {};

    for (const p of filtered) {
      const tot = Math.max(0, Number(p.totalPaise || p.grandTotalPaise || 0));
      const paid = Math.max(
        0,
        Number(p.paidPaise !== undefined ? p.paidPaise : p.status === 'Paid' ? tot : 0)
      );
      totalPurchasesPaise += tot;
      paidPaise += paid;
      if (p.received === false) pendingReceipts += 1;
      else receivedValuePaise += tot;

      const sName = String(p.supplierName || p.supplier || 'Supplier').trim() || 'Supplier';
      const sKey = sName.toLowerCase();
      if (!bySupplier[sKey]) bySupplier[sKey] = { name: sName, totalPaise: 0, duePaise: 0 };
      bySupplier[sKey].totalPaise += tot;
      bySupplier[sKey].duePaise += Math.max(0, tot - paid);
    }

    return {
      count: filtered.length,
      totalPurchasesPaise,
      receivedValuePaise,
      paidPaise,
      outstandingPaise: Math.max(0, totalPurchasesPaise - paidPaise),
      pendingReceipts,
      suppliersList: Object.values(bySupplier).sort(
        (a, b) => b.totalPaise - a.totalPaise
      ),
    };
  }, [safePurchases, dateRange, preset]);

  const inventoryMetrics = useMemo(() => {
    const active = safeItems.filter((it) => !it?.archived);
    let totalUnits = 0;
    let valuationPaise = 0;
    let lowStock = 0;
    let outOfStock = 0;

    for (const it of active) {
      const qty = Math.max(0, Number(it.currentStock || 0));
      const costP = Math.max(0, Number(it.costPricePaise || 0));
      const minA = Math.max(0, Number(it.minStockAlert ?? 5));
      totalUnits += qty;
      valuationPaise += qty * costP;
      if (qty <= 0) outOfStock += 1;
      else if (qty <= minA) lowStock += 1;
    }

    return {
      totalProducts: active.length,
      totalUnits,
      valuationPaise,
      lowStock,
      outOfStock,
    };
  }, [safeItems]);

  const repairMetrics = useMemo(() => {
    const filtered = safeRepairs.filter((r) =>
      inSelectedRange(r?.receivedDate || r?.date || r?.createdAt)
    );
    let completed = 0;
    let pending = 0;
    let revenuePaise = 0;
    let expensePaise = 0;

    for (const r of filtered) {
      const st = String(r.status || '').toLowerCase();
      if (st.includes('complet') || st.includes('deliver') || st.includes('done')) {
        completed += 1;
      } else {
        pending += 1;
      }
      revenuePaise += getRepairChargePaise(r);
      expensePaise += getRepairExpensePaise(r);
    }

    return {
      total: filtered.length,
      completed,
      pending,
      revenuePaise,
      expensePaise,
      profitPaise: revenuePaise - expensePaise,
    };
  }, [safeRepairs, dateRange, preset]);

  const warrantyMetrics = useMemo(() => {
    const coveredBills = periodBills.filter(
      (b) => Number(b?.warrantyMonths || 0) > 0
    );
    let expired = 0;
    for (const b of coveredBills) {
      if (typeof isWarrantyExpired === 'function' && isWarrantyExpired(b)) {
        expired += 1;
      }
    }
    return {
      totalCovered: coveredBills.length,
      activeCount: Math.max(0, coveredBills.length - expired),
      expiredCount: expired,
    };
  }, [periodBills, isWarrantyExpired]);

  // Interactive SVG Chart Buckets (Daily / Weekly / Monthly / Yearly)
  const trendBuckets = useMemo(() => {
    const map: Record<
      string,
      { label: string; salesPaise: number; earningPaise: number; bills: number }
    > = {};

    for (const b of periodBills) {
      const dt = parseDateSafe(b.billDate || b.createdAt || b.date);
      const amt = Math.max(0, Number(b.totalPaise || 0));
      const earn = amt - getLineCostPaise(b);
      let key = toIsoDay(now);
      let label = key;

      if (dt) {
        if (granularity === 'yearly') {
          key = String(dt.getFullYear());
          label = key;
        } else if (granularity === 'monthly') {
          key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
          label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        } else if (granularity === 'weekly') {
          const weekNo = Math.max(1, Math.ceil(dt.getDate() / 7));
          key = `${dt.getFullYear()}-${dt.getMonth() + 1}-W${weekNo}`;
          label = `W${weekNo}`;
        } else {
          key = toIsoDay(dt);
          label = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        }
      }

      if (!map[key]) {
        map[key] = { label, salesPaise: 0, earningPaise: 0, bills: 0 };
      }
      map[key].salesPaise += amt;
      map[key].earningPaise += earn;
      map[key].bills += 1;
    }

    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, val]) => val);
  }, [periodBills, granularity, now]);

  const activePoint =
    selectedBucketIdx !== null && trendBuckets[selectedBucketIdx]
      ? trendBuckets[selectedBucketIdx]
      : trendBuckets.length > 0
      ? trendBuckets[trendBuckets.length - 1]
      : null;

  const filteredProductEarnings = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allProductsEarnings;
    return allProductsEarnings.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [allProductsEarnings, productSearch]);

  const handlePrint = () => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.print === 'function'
    ) {
      window.print();
    }
    setExportNotice(t('Print view opened.', 'प्रिंट व्यू खोला गया।'));
  };

  const handleExportCsv = () => {
    const header = [
      'Product Name',
      'Brand',
      'Category',
      'Sold Qty',
      'Revenue (INR)',
      'Cost (INR)',
      'Earning / Profit (INR)',
    ];
    const linesCsv = [
      header.join(','),
      ...filteredProductEarnings.map((p) =>
        [
          `"${p.name.replace(/"/g, '""')}"`,
          `"${p.brand.replace(/"/g, '""')}"`,
          `"${p.category.replace(/"/g, '""')}"`,
          String(p.soldQty),
          (p.revenuePaise / 100).toFixed(2),
          (p.cogsPaise / 100).toFixed(2),
          (p.earningPaise / 100).toFixed(2),
        ].join(',')
      ),
    ].join('\n');

    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof document !== 'undefined'
    ) {
      const blob = new Blob([linesCsv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ajit-enterprises-earnings-${toIsoDay(now)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setExportNotice(t('Excel/CSV exported.', 'Excel/CSV डाउनलोड हो गया।'));
  };

  const handleExportPdf = () => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.print === 'function'
    ) {
      window.print();
    }
    setExportNotice(t('Choose Save as PDF in print dialog.', 'प्रिंट विंडो में Save as PDF चुनें।'));
  };

  // SVG Chart dimensions
  const chartHeight = 180;
  const plotTop = 14;
  const plotBottom = 146;
  const plotHeight = plotBottom - plotTop;
  const maxSales = Math.max(1, ...trendBuckets.map((b) => b.salesPaise));
  const barWidth = 28;
  const barGap = 18;
  const svgWidth = Math.max(
    420,
    trendBuckets.length * (barWidth + barGap) + 40
  );

  return (
    <View style={styles.rootStack}>
      {!!exportNotice && (
        <View
          style={[
            styles.noticeBanner,
            { backgroundColor: palette.greenTint, borderColor: palette.green },
          ]}
        >
          <Check size={15} color={palette.green} />
          <Text style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}>
            {exportNotice}
          </Text>
        </View>
      )}

      {/* Clean Header Bar (non-clipping wrap) */}
      <View
        style={[
          styles.headerCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleCol}>
            <Text style={[styles.titleTxt, { color: palette.text }]}>
              {t('Analytics & Reports', 'रिपोर्ट व एनालिटिक्स')}
            </Text>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Period:', 'अवधि:')}{' '}
              <Text style={{ color: palette.blue, fontWeight: '700' }}>
                {dateRange.label}
              </Text>
            </Text>
          </View>

          <View style={styles.exportRow}>
            <TouchableOpacity
              style={[
                styles.exportBtn,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
              onPress={handleExportPdf}
            >
              <FileText size={14} color={palette.red} />
              <Text style={[styles.exportBtnTxt, { color: palette.text }]}>PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.exportBtn,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
              onPress={handleExportCsv}
            >
              <FileSpreadsheet size={14} color={palette.green} />
              <Text style={[styles.exportBtnTxt, { color: palette.text }]}>Excel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.exportBtn,
                { backgroundColor: palette.blueTint, borderColor: palette.blue },
              ]}
              onPress={handlePrint}
            >
              <Printer size={14} color={palette.blue} />
              <Text style={[styles.exportBtnTxt, { color: palette.blue }]}>
                {t('Print', 'प्रिंट')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.presetsRow}>
          <Calendar size={14} color={palette.muted} />
          {(
            [
              { id: 'today', label: t('Today', 'आज') },
              { id: 'yesterday', label: t('Yesterday', 'कल') },
              { id: '7d', label: t('Last 7 Days', '7 दिन') },
              { id: 'this_month', label: t('This Month', 'इस महीना') },
              { id: 'last_month', label: t('Last Month', 'पिछला महीना') },
              { id: 'this_year', label: t('This Year', 'इस साल') },
              { id: 'custom', label: t('Custom', 'कस्टम') },
            ] as { id: DatePreset; label: string }[]
          ).map((pr) => {
            const active = preset === pr.id;
            return (
              <TouchableOpacity
                key={pr.id}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? palette.blue : palette.cardSub,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => {
                  setPreset(pr.id);
                  setSelectedBucketIdx(null);
                }}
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
                  { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text },
                ]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={palette.muted}
                value={customFrom}
                onChangeText={setCustomFrom}
              />
              <TextInput
                style={[
                  styles.dateField,
                  { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text },
                ]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={palette.muted}
                value={customTo}
                onChangeText={setCustomTo}
              />
            </View>
          )}
        </View>
      </View>

      {/* Navigation Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {(
          [
            { id: 'overview', label: t('Overview', 'ओवरव्यू') },
            { id: 'sales', label: t('Sales & Payments', 'बिक्री व भुगतान') },
            { id: 'profit', label: t('Profit & Expenses', 'मुनाफा व खर्च') },
            { id: 'purchases', label: t('Purchases', 'खरीद') },
            { id: 'inventory', label: t('Inventory', 'स्टॉक') },
            { id: 'customers', label: t('Customers', 'ग्राहक') },
            { id: 'repairs', label: t('Repairs', 'रिपेयर') },
            { id: 'warranty', label: t('Warranty', 'वारंटी') },
          ] as { id: AnalyticsTab; label: string }[]
        ).map((tb) => {
          const active = activeTab === tb.id;
          return (
            <TouchableOpacity
              key={tb.id}
              style={[
                styles.tabPill,
                {
                  backgroundColor: active ? palette.blue : palette.card,
                  borderColor: active ? palette.blue : palette.border,
                },
              ]}
              onPress={() => setActiveTab(tb.id)}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.text,
                  fontSize: 12.5,
                  fontWeight: '600',
                }}
              >
                {tb.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ================= TAB 1: OVERVIEW ================= */}
      {activeTab === 'overview' && (
        <>
          {/* 4 Main KPI Cards */}
          <View style={styles.fourKpiGrid}>
            <View
              style={[
                styles.kpiCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.kpiLbl, { color: palette.muted }]}>
                  {t('Total Sales', 'कुल बिक्री')}
                </Text>
                <View style={[styles.iconTile, { backgroundColor: palette.blueTint }]}>
                  <TrendingUp size={16} color={palette.blue} />
                </View>
              </View>
              <Text style={[styles.kpiNum, { color: palette.text }]}>
                {formatInr(salesMetrics.netSalesPaise)}
              </Text>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {salesMetrics.totalBills} {t('bills', 'बिल')} • {salesMetrics.totalItemsSold}{' '}
                {t('items sold', 'बिके आइटम')}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.kpiLbl, { color: palette.muted }]}>
                  {t('Gross Profit', 'सकल मुनाफा')}
                </Text>
                <View style={[styles.iconTile, { backgroundColor: palette.greenTint }]}>
                  <Wallet size={16} color={palette.green} />
                </View>
              </View>
              <Text
                style={[
                  styles.kpiNum,
                  {
                    color:
                      salesMetrics.grossProfitPaise >= 0
                        ? palette.green
                        : palette.red,
                  },
                ]}
              >
                {formatInr(salesMetrics.grossProfitPaise)}
              </Text>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Net sales minus COGS', 'बिक्री में से लागत घटाकर')}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.kpiLbl, { color: palette.muted }]}>
                  {t('Total Purchases', 'कुल खरीद')}
                </Text>
                <View style={[styles.iconTile, { backgroundColor: palette.blueTint }]}>
                  <ShoppingCart size={16} color={palette.blue} />
                </View>
              </View>
              <Text style={[styles.kpiNum, { color: palette.text }]}>
                {formatInr(purchaseMetrics.totalPurchasesPaise)}
              </Text>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Due:', 'बाकी:')} {formatInr(purchaseMetrics.outstandingPaise)}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.kpiLbl, { color: palette.muted }]}>
                  {t('Operating Expenses', 'परिचालन खर्च')}
                </Text>
                <View
                  style={[
                    styles.iconTile,
                    { backgroundColor: 'rgba(217, 119, 6, 0.12)' },
                  ]}
                >
                  <Receipt size={16} color={palette.orange} />
                </View>
              </View>
              <Text style={[styles.kpiNum, { color: palette.orange }]}>
                {formatInr(salesMetrics.operatingExpensesPaise)}
              </Text>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Collected:', 'जमा:')} {formatInr(salesMetrics.paidPaise)}
              </Text>
            </View>
          </View>

          {/* Secondary Indicators Strip */}
          <View
            style={[
              styles.secondaryStrip,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.miniStat}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Avg Bill Value', 'औसत बिल')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {formatInr(salesMetrics.avgBillPaise)}
              </Text>
            </View>

            <View style={styles.miniStat}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Payments Collected', 'प्राप्त भुगतान')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.green }]}>
                {formatInr(salesMetrics.paidPaise)}
              </Text>
            </View>

            <View style={styles.miniStat}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Customer Due', 'ग्राहक बकाया')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.red }]}>
                {formatInr(salesMetrics.duePaise)}
              </Text>
            </View>

            <View style={styles.miniStat}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Supplier Due', 'सप्लायर बकाया')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.red }]}>
                {formatInr(purchaseMetrics.outstandingPaise)}
              </Text>
            </View>
          </View>

          {/* Interactive SVG Graph + Financial Summary */}
          <View style={styles.twoPanelRow}>
            <View
              style={[
                styles.panelCard,
                { flex: 1.45, minWidth: 330, backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.cardHeading, { color: palette.text }]}>
                  {t('Sales Graph', 'बिक्री ग्राफ')}
                </Text>
                <View style={styles.inlineGap6}>
                  {(
                    [
                      { id: 'daily', label: t('Daily', 'दैनिक') },
                      { id: 'weekly', label: t('Weekly', 'साप्ताहिक') },
                      { id: 'monthly', label: t('Monthly', 'मासिक') },
                      { id: 'yearly', label: t('Yearly', 'वार्षिक') },
                    ] as { id: Granularity; label: string }[]
                  ).map((g) => {
                    const active = granularity === g.id;
                    return (
                      <TouchableOpacity
                        key={g.id}
                        style={[
                          styles.tinyChip,
                          {
                            backgroundColor: active ? palette.blue : palette.cardSub,
                            borderColor: active ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => {
                          setGranularity(g.id);
                          setSelectedBucketIdx(null);
                        }}
                      >
                        <Text
                          style={{
                            color: active ? '#FFFFFF' : palette.text,
                            fontSize: 11.5,
                            fontWeight: '600',
                          }}
                        >
                          {g.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {activePoint && (
                <View
                  style={[
                    styles.pointInspectBar,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {activePoint.label} ({activePoint.bills} {t('bills', 'बिल')})
                  </Text>
                  <Text style={{ color: palette.blue, fontSize: 13.5, fontWeight: '700' }}>
                    {t('Sales:', 'बिक्री:')} {formatInr(activePoint.salesPaise)} •{' '}
                    <Text style={{ color: palette.green }}>
                      {t('Earning:', 'कमाई:')} {formatInr(activePoint.earningPaise)}
                    </Text>
                  </Text>
                </View>
              )}

              {trendBuckets.length === 0 ? (
                <View
                  style={[
                    styles.emptyGraphBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t(
                      'No sales data for this period. Try switching to This Month or Last 7 Days.',
                      'इस अवधि में बिक्री का डेटा नहीं है। This Month या 7 दिन चुनें।'
                    )}
                  </Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <Svg width={svgWidth} height={chartHeight}>
                    <Line
                      x1={12}
                      y1={plotBottom}
                      x2={svgWidth - 12}
                      y2={plotBottom}
                      stroke={palette.border}
                      strokeWidth={1.2}
                    />
                    {trendBuckets.map((bk, idx) => {
                      const ratio = Math.max(
                        0.04,
                        Math.min(1, bk.salesPaise / maxSales)
                      );
                      const barH = Math.round(ratio * plotHeight);
                      const x = 20 + idx * (barWidth + barGap);
                      const y = plotBottom - barH;
                      const isSelected =
                        selectedBucketIdx === idx ||
                        (selectedBucketIdx === null && idx === trendBuckets.length - 1);

                      return (
                        <React.Fragment key={`${bk.label}-${idx}`}>
                          <Rect
                            x={x}
                            y={y}
                            width={barWidth}
                            height={barH}
                            rx={6}
                            fill={isSelected ? palette.blue : palette.blueSoft}
                            onPress={() => setSelectedBucketIdx(idx)}
                          />
                          <SvgText
                            x={x + barWidth / 2}
                            y={plotBottom + 18}
                            fontSize="10.5"
                            fill={palette.muted}
                            textAnchor="middle"
                          >
                            {bk.label}
                          </SvgText>
                        </React.Fragment>
                      );
                    })}
                  </Svg>
                </ScrollView>
              )}
            </View>

            {/* Financial Summary */}
            <View
              style={[
                styles.panelCard,
                { flex: 1, minWidth: 280, backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.cardHeading, { color: palette.text }]}>
                {t('Financial Summary', 'वित्तीय सारांश')}
              </Text>

              <View style={styles.summaryRow}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Net Sales', 'शुद्ध बिक्री')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {formatInr(salesMetrics.netSalesPaise)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Cost of Goods Sold (COGS)', 'बेचे गए माल की लागत')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {formatInr(salesMetrics.totalCogsPaise)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Gross Profit', 'सकल मुनाफा')}
                </Text>
                <Text
                  style={[
                    styles.semiTxt,
                    {
                      color:
                        salesMetrics.grossProfitPaise >= 0
                          ? palette.green
                          : palette.red,
                    },
                  ]}
                >
                  {formatInr(salesMetrics.grossProfitPaise)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Operating Expenses', 'परिचालन खर्च')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.orange }]}>
                  {formatInr(salesMetrics.operatingExpensesPaise)}
                </Text>
              </View>

              <View
                style={[
                  styles.summaryRow,
                  { borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 10 },
                ]}
              >
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {t('Net Operating Profit', 'शुद्ध परिचालन लाभ')}
                </Text>
                <Text
                  style={{
                    color:
                      salesMetrics.netOperatingProfitPaise >= 0
                        ? palette.green
                        : palette.red,
                    fontSize: 15,
                    fontWeight: '700',
                  }}
                >
                  {formatInr(salesMetrics.netOperatingProfitPaise)}
                </Text>
              </View>
            </View>
          </View>

          {/* All Products Earning Info (Synced with Catalog & Sales/COGS) */}
          <View
            style={[
              styles.panelCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.earningHeaderRow}>
              <View style={styles.inlineGap8}>
                <Award size={16} color={palette.blue} />
                <Text style={[styles.cardHeading, { color: palette.text }]}>
                  {t('Products Earning Breakdown', 'प्रोडक्ट्स कमाई विवरण')} (
                  {filteredProductEarnings.length})
                </Text>
              </View>

              <TextInput
                style={[
                  styles.miniSearchInput,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder={t('Filter product or brand...', 'प्रोडक्ट या ब्रांड खोजें...')}
                placeholderTextColor={palette.muted}
                value={productSearch}
                onChangeText={setProductSearch}
              />
            </View>

            {filteredProductEarnings.length === 0 ? (
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('No products available.', 'कोई प्रोडक्ट उपलब्ध नहीं है।')}
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ minWidth: 760, gap: 6 }}>
                  <View
                    style={[
                      styles.earningHeadRow,
                      { backgroundColor: palette.cardSub, borderColor: palette.border },
                    ]}
                  >
                    <Text style={[styles.eColName, { color: palette.muted }]}>
                      {t('Product', 'प्रोडक्ट')}
                    </Text>
                    <Text style={[styles.eColNum, { color: palette.muted }]}>
                      {t('Sold', 'बिका')}
                    </Text>
                    <Text style={[styles.eColNum, { color: palette.muted }]}>
                      {t('Revenue', 'बिक्री')}
                    </Text>
                    <Text style={[styles.eColNum, { color: palette.muted }]}>
                      {t('Cost', 'लागत')}
                    </Text>
                    <Text style={[styles.eColNum, { color: palette.muted }]}>
                      {t('Earning', 'कमाई')}
                    </Text>
                    <Text style={[styles.eColNum, { color: palette.muted }]}>
                      {t('Stock', 'स्टॉक')}
                    </Text>
                  </View>

                  {filteredProductEarnings.map((pr, idx) => (
                    <View
                      key={pr.key}
                      style={[
                        styles.earningDataRow,
                        idx < filteredProductEarnings.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: palette.border,
                        },
                      ]}
                    >
                      <View style={styles.eColName}>
                        <Text numberOfLines={1} style={[styles.semiTxt, { color: palette.text }]}>
                          {pr.name}
                        </Text>
                        <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                          {pr.brand} • {pr.category}
                        </Text>
                      </View>

                      <Text style={[styles.eColNum, { color: palette.text, fontWeight: '600' }]}>
                        {pr.soldQty} {pr.unit}
                      </Text>

                      <Text style={[styles.eColNum, { color: palette.blue, fontWeight: '700' }]}>
                        {formatInr(pr.revenuePaise)}
                      </Text>

                      <Text style={[styles.eColNum, { color: palette.muted }]}>
                        {formatInr(pr.cogsPaise)}
                      </Text>

                      <Text
                        style={[
                          styles.eColNum,
                          {
                            color: pr.earningPaise >= 0 ? palette.green : palette.red,
                            fontWeight: '700',
                          },
                        ]}
                      >
                        {formatInr(pr.earningPaise)}
                      </Text>

                      <Text style={[styles.eColNum, { color: palette.text }]}>
                        {pr.currentStock} {pr.unit}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </>
      )}

      {/* ================= TAB 2: SALES & PAYMENTS ================= */}
      {activeTab === 'sales' && (
        <View style={{ gap: 14 }}>
          <View
            style={[
              styles.panelCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.cardHeading, { color: palette.text }]}>
              {t('Sales & Collection Breakdown', 'बिक्री व भुगतान विवरण')}
            </Text>
            <View style={styles.detailGrid}>
              <View style={styles.detailCell}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Paid Bills', 'चुकाया गया')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.green }]}>
                  {formatInr(salesMetrics.paidPaise)}
                </Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Partial Due', 'आंशिक बकाया')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.orange }]}>
                  {formatInr(salesMetrics.partialPaise)}
                </Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Unpaid Due', 'बिना जमा बकाया')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.red }]}>
                  {formatInr(salesMetrics.unpaidPaise)}
                </Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Discounts / Returns', 'छूट / वापसी')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {formatInr(salesMetrics.totalDiscountPaise)} /{' '}
                  {formatInr(salesMetrics.returnsPaise)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.twoPanelRow}>
            <View
              style={[
                styles.panelCard,
                { flex: 1, minWidth: 260, backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.cardHeading, { color: palette.text }]}>
                {t('Sales by Category', 'कैटेगरी अनुसार बिक्री')}
              </Text>
              {salesMetrics.categoriesList.length === 0 ? (
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('No category data.', 'कोई डेटा नहीं है।')}
                </Text>
              ) : (
                salesMetrics.categoriesList.map((c) => (
                  <View key={c.label} style={styles.summaryRow}>
                    <Text style={[styles.semiTxt, { color: palette.text }]}>{c.label}</Text>
                    <Text style={{ color: palette.blue, fontWeight: '700' }}>
                      {formatInr(c.revenuePaise)}
                    </Text>
                  </View>
                ))
              )}
            </View>

            <View
              style={[
                styles.panelCard,
                { flex: 1, minWidth: 260, backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.cardHeading, { color: palette.text }]}>
                {t('Sales by Brand & Payment Mode', 'ब्रांड व भुगतान माध्यम')}
              </Text>
              <View style={styles.summaryRow}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>UPI</Text>
                <Text style={[styles.semiTxt, { color: palette.blue }]}>
                  {formatInr(salesMetrics.upiPaise)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {t('Cash', 'कैश')}
                </Text>
                <Text style={[styles.semiTxt, { color: palette.green }]}>
                  {formatInr(salesMetrics.cashPaise)}
                </Text>
              </View>
              {salesMetrics.brandsList.slice(0, 5).map((br) => (
                <View key={br.label} style={styles.summaryRow}>
                  <Text style={[styles.semiTxt, { color: palette.text }]}>{br.label}</Text>
                  <Text style={{ color: palette.text, fontWeight: '600' }}>
                    {formatInr(br.revenuePaise)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* ================= TAB 3: PROFIT & EXPENSES ================= */}
      {activeTab === 'profit' && (
        <View
          style={[
            styles.panelCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardHeading, { color: palette.text }]}>
            {t('Profit & Expense Breakdown', 'मुनाफा व खर्च विवरण')}
          </Text>
          <View style={styles.summaryRow}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Net Sales', 'शुद्ध बिक्री')}
            </Text>
            <Text style={[styles.semiTxt, { color: palette.text }]}>
              {formatInr(salesMetrics.netSalesPaise)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Cost of Goods Sold (COGS)', 'लागत (COGS)')}
            </Text>
            <Text style={[styles.semiTxt, { color: palette.text }]}>
              {formatInr(salesMetrics.totalCogsPaise)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Gross Profit', 'सकल मुनाफा')}
            </Text>
            <Text style={{ color: palette.green, fontSize: 14, fontWeight: '700' }}>
              {formatInr(salesMetrics.grossProfitPaise)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Operating Expenses', 'परिचालन खर्च')}
            </Text>
            <Text style={[styles.semiTxt, { color: palette.orange }]}>
              {formatInr(salesMetrics.operatingExpensesPaise)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.semiTxt, { color: palette.text }]}>
              {t('Net Operating Profit', 'शुद्ध मुनाफा')}
            </Text>
            <Text style={{ color: palette.green, fontSize: 15, fontWeight: '700' }}>
              {formatInr(salesMetrics.netOperatingProfitPaise)}
            </Text>
          </View>
        </View>
      )}

      {/* ================= TAB 4: PURCHASES ================= */}
      {activeTab === 'purchases' && (
        <View
          style={[
            styles.panelCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardHeading, { color: palette.text }]}>
            {t('Purchase Summary', 'खरीद सारांश')} ({purchaseMetrics.count})
          </Text>
          <View style={styles.summaryRow}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Total Purchases', 'कुल खरीद')}
            </Text>
            <Text style={[styles.semiTxt, { color: palette.text }]}>
              {formatInr(purchaseMetrics.totalPurchasesPaise)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Paid to Suppliers', 'सप्लायर भुगतान')}
            </Text>
            <Text style={[styles.semiTxt, { color: palette.green }]}>
              {formatInr(purchaseMetrics.paidPaise)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('Outstanding Supplier Due', 'सप्लायर बकाया')}
            </Text>
            <Text style={{ color: palette.red, fontSize: 14, fontWeight: '700' }}>
              {formatInr(purchaseMetrics.outstandingPaise)}
            </Text>
          </View>
        </View>
      )}

      {/* ================= TAB 5: INVENTORY ================= */}
      {activeTab === 'inventory' && (
        <View
          style={[
            styles.panelCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.inlineGap8}>
            <Package size={16} color={palette.blue} />
            <Text style={[styles.cardHeading, { color: palette.text }]}>
              {t('Inventory Valuation & Stock', 'स्टॉक मूल्यांकन व स्थिति')}
            </Text>
          </View>
          <View style={styles.detailGrid}>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Total Products', 'कुल प्रोडक्ट्स')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {inventoryMetrics.totalProducts}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Total Stock Units', 'कुल यूनिट')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.blue }]}>
                {inventoryMetrics.totalUnits}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Estimated Value', 'अनुमानित मूल्य')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.green }]}>
                {formatInr(inventoryMetrics.valuationPaise)}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Low / Out of Stock', 'कम / खत्म स्टॉक')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.orange }]}>
                {inventoryMetrics.lowStock} / {inventoryMetrics.outOfStock}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* ================= TAB 6: CUSTOMERS ================= */}
      {activeTab === 'customers' && (
        <View
          style={[
            styles.panelCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardHeading, { color: palette.text }]}>
            {t('Customer Sales & Dues', 'ग्राहक बिक्री व बकाया')} ({safeCustomers.length || salesMetrics.customersList.length})
          </Text>
          {salesMetrics.customersList.length === 0 ? (
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {t('No customer transactions in this period.', 'इस अवधि में ग्राहक रिकॉर्ड नहीं है।')}
            </Text>
          ) : (
            salesMetrics.customersList.slice(0, 10).map((cu) => (
              <View key={`${cu.name}-${cu.phone}`} style={styles.summaryRow}>
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {cu.name} {cu.phone ? `• ${cu.phone}` : ''}
                </Text>
                <Text style={{ color: palette.blue, fontSize: 13.5, fontWeight: '700' }}>
                  {formatInr(cu.totalPaise)}
                  {cu.duePaise > 0
                    ? ` (${t('Due:', 'बाकी:')} ${formatInr(cu.duePaise)})`
                    : ''}
                </Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* ================= TAB 7: REPAIRS ================= */}
      {activeTab === 'repairs' && (
        <View
          style={[
            styles.panelCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardHeading, { color: palette.text }]}>
            {t('Repairs Summary', 'रिपेयर सारांश')}
          </Text>
          <View style={styles.detailGrid}>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Total Repairs', 'कुल रिपेयर')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {repairMetrics.total}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Completed', 'पूर्ण')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.green }]}>
                {repairMetrics.completed}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Pending', 'बाकी')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.orange }]}>
                {repairMetrics.pending}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Repair Revenue', 'रिपेयर आय')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.blue }]}>
                {formatInr(repairMetrics.revenuePaise)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* ================= TAB 8: WARRANTY ================= */}
      {activeTab === 'warranty' && (
        <View
          style={[
            styles.panelCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardHeading, { color: palette.text }]}>
            {t('Warranty Summary', 'वारंटी सारांश')}
          </Text>
          <View style={styles.detailGrid}>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Covered Items', 'वारंटी आइटम')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {warrantyMetrics.totalCovered}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Active Warranties', 'चालू वारंटी')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.green }]}>
                {warrantyMetrics.activeCount}
              </Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Expired', 'समाप्त')}
              </Text>
              <Text style={[styles.semiTxt, { color: palette.red }]}>
                {warrantyMetrics.expiredCount}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rootStack: { gap: 16 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  inlineGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inlineGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleTxt: { fontSize: 21, fontWeight: '700' },
  cardHeading: { fontSize: 16.5, fontWeight: '700' },
  semiTxt: { fontSize: 13.5, fontWeight: '700' },
  mutedTxt: { fontSize: 12.5, fontWeight: '500' },

  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },

  headerCard: {
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    gap: 12,
    overflow: 'hidden',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 220,
    gap: 3,
  },
  exportRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  exportBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exportBtnTxt: { fontSize: 12, fontWeight: '700' },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  presetChip: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateField: {
    height: 32,
    width: 122,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    fontSize: 12,
  },

  tabPill: {
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fourKpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    minWidth: 205,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    gap: 6,
  },
  kpiLbl: { fontSize: 12.5, fontWeight: '500' },
  kpiNum: { fontSize: 22, fontWeight: '700' },
  iconTile: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryStrip: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  miniStat: { minWidth: 140, flex: 1, gap: 3 },

  twoPanelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  panelCard: {
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    gap: 12,
  },
  tinyChip: {
    height: 28,
    paddingHorizontal: 9,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointInspectBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
  },
  emptyGraphBox: {
    padding: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  detailCell: { minWidth: 165, flex: 1, gap: 3 },

  earningHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  miniSearchInput: {
    width: 220,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12.5,
  },
  earningHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    gap: 8,
  },
  earningDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  eColName: {
    width: 240,
    gap: 2,
  },
  eColNum: {
    width: 95,
    fontSize: 12.5,
    textAlign: 'right',
  },
});