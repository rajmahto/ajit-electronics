import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Platform,
} from 'react-native';
import {
  ShoppingCart,
  PackageCheck,
  Wallet,
  Clock,
  Plus,
  Search,
  Eye,
  Edit3,
  Printer,
  CreditCard,
  Truck,
  X,
  Check,
  Trash2,
  Building2,
  RotateCcw,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';
import {
  getAutoProductPhoto,
  ProductCategoryKey,
} from '../../utils/catalogImages';

export interface PurchasesPalette {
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

type PurchaseTab = 'purchases' | 'suppliers' | 'payments';
type PaymentState = 'Paid' | 'Partial' | 'Unpaid';
type StockState = 'Received' | 'Partially Received' | 'Pending';

interface PurchaseLineItem {
  id: string;
  productId?: string;
  productName: string;
  brand: string;
  category: ProductCategoryKey;
  unit: string;
  orderedQty: number;
  receivedQty: number;
  purchaseRatePaise: number;
  gstPct: number;
  discountPaise: number;
  imageUri: string;
}

interface PurchasePaymentRecord {
  id: string;
  date: string;
  mode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Other';
  amountPaise: number;
  reference?: string;
}

interface PurchaseRecord {
  id: string;
  purchaseId: string;
  supplierId: string;
  supplierName: string;
  companyName: string;
  supplierPhone: string;
  invoiceNumber: string;
  purchaseDate: string;
  expectedDeliveryDate?: string;
  items: PurchaseLineItem[];
  transportPaise: number;
  extraExpensePaise: number;
  subtotalPaise: number;
  totalDiscountPaise: number;
  totalGstPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  payments: PurchasePaymentRecord[];
  status: 'Active' | 'Cancelled';
  updatedAt: string;
}

interface SupplierProfile {
  id: string;
  name: string;
  companyName: string;
  phone: string;
}

const UNIT_LIST = ['Piece', 'Box', 'Coil', 'Meter', 'Set', 'Roll'];
const PAYMENT_MODES: ('Cash' | 'UPI' | 'Bank Transfer' | 'Other')[] = [
  'Cash',
  'UPI',
  'Bank Transfer',
  'Other',
];

const formatInr = (paise: number): string => {
  const rs = (Number.isFinite(paise) ? paise : 0) / 100;
  return `₹${rs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

const toIsoDay = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const normalizePhone = (raw: any): string =>
  String(raw || '').replace(/\D/g, '').slice(-10);

const computeLineTotals = (line: PurchaseLineItem) => {
  const ord = Math.max(0, Number(line.orderedQty || 0));
  const rec = Math.max(
    0,
    Math.min(ord || Number(line.receivedQty || 0), Number(line.receivedQty || 0))
  );
  const rate = Math.max(0, Number(line.purchaseRatePaise || 0));
  const disc = Math.max(0, Number(line.discountPaise || 0));
  const gst = Math.max(0, Number(line.gstPct || 0));

  const gross = rate * ord;
  const taxable = Math.max(0, gross - disc);
  const gstAmt = Math.round((taxable * gst) / 100);
  const lineTotal = taxable + gstAmt;

  return { ord, rec, gross, taxable, gstAmt, lineTotal };
};

const computePurchaseFinancials = (
  lines: PurchaseLineItem[],
  transportPaise: number,
  extraExpensePaise: number
) => {
  let subtotalPaise = 0;
  let totalDiscountPaise = 0;
  let totalGstPaise = 0;
  let linesSumPaise = 0;
  let orderedUnits = 0;
  let receivedUnits = 0;

  for (const ln of lines) {
    const t = computeLineTotals(ln);
    subtotalPaise += t.gross;
    totalDiscountPaise += Math.max(0, Number(ln.discountPaise || 0));
    totalGstPaise += t.gstAmt;
    linesSumPaise += t.lineTotal;
    orderedUnits += t.ord;
    receivedUnits += t.rec;
  }

  const tr = Math.max(0, Number(transportPaise || 0));
  const ex = Math.max(0, Number(extraExpensePaise || 0));
  const grandTotalPaise = linesSumPaise + tr + ex;
  const pendingUnits = Math.max(0, orderedUnits - receivedUnits);

  return {
    subtotalPaise,
    totalDiscountPaise,
    totalGstPaise,
    transportPaise: tr,
    extraExpensePaise: ex,
    grandTotalPaise,
    orderedUnits,
    receivedUnits,
    pendingUnits,
  };
};

const getPaymentState = (p: PurchaseRecord): PaymentState => {
  if (p.paidPaise >= p.grandTotalPaise && p.grandTotalPaise > 0) return 'Paid';
  if (p.paidPaise > 0) return 'Partial';
  return 'Unpaid';
};

const getStockState = (p: PurchaseRecord): StockState => {
  const fin = computePurchaseFinancials(p.items, p.transportPaise, p.extraExpensePaise);
  if (fin.orderedUnits > 0 && fin.receivedUnits >= fin.orderedUnits) return 'Received';
  if (fin.receivedUnits > 0) return 'Partially Received';
  return 'Pending';
};

const makeBlankLine = (idx: number): PurchaseLineItem => ({
  id: `line-${Date.now()}-${idx}`,
  productName: '',
  brand: '',
  category: 'wiring',
  unit: 'Piece',
  orderedQty: 1,
  receivedQty: 1,
  purchaseRatePaise: 0,
  gstPct: 18,
  discountPaise: 0,
  imageUri: '',
});

export const DesktopPurchasesView: React.FC<{
  palette: PurchasesPalette;
}> = ({ palette }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const {
    items,
    purchases: contextPurchases,
    addNewProduct,
    restockProduct,
    adjustStock,
  } = invCtx || {};

  const safeCatalogItems: any[] = Array.isArray(items) ? items : [];
  const now = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDay(now), [now]);
  const monthPrefix = useMemo(() => todayIso.slice(0, 7), [todayIso]);

  const initialPurchases = useMemo((): PurchaseRecord[] => {
    if (!Array.isArray(contextPurchases) || contextPurchases.length === 0) {
      return [];
    }
    return contextPurchases.map((p: any, idx: number) => {
      const rateP = Math.max(0, Number(p.costPricePaise || p.totalPaise || 0));
      const ord = Math.max(1, Number(p.qty || 1));
      const rec =
        p.received === false
          ? 0
          : Math.max(0, Math.min(ord, Number(p.receivedQty ?? ord)));
      const line: PurchaseLineItem = {
        id: `init-ln-${p.id || idx}`,
        productId: p.productId,
        productName: p.productName || p.name || t('Item', 'सामान'),
        brand: p.brand || 'Generic',
        category:
          p.category === 'wiring' ||
          p.category === 'lighting' ||
          p.category === 'appliances'
            ? p.category
            : 'other',
        unit: p.unit || 'Piece',
        orderedQty: ord,
        receivedQty: rec,
        purchaseRatePaise: Math.round(rateP / ord),
        gstPct: Number(p.gstRate || 0),
        discountPaise: 0,
        imageUri: p.imageUri || '',
      };
      const fin = computePurchaseFinancials([line], 0, 0);
      const totalP = Number(p.totalPaise || fin.grandTotalPaise || 0);
      const paidP = Math.max(
        0,
        Number(p.paidPaise ?? (p.status === 'Paid' ? totalP : 0))
      );
      return {
        id: String(p.id || `pur-${idx + 1}`),
        purchaseId: String(p.purchaseNo || p.purchaseId || `PUR-${1001 + idx}`),
        supplierId: String(p.supplierId || `sup-${idx + 1}`),
        supplierName: String(p.supplierName || p.supplier || t('Supplier', 'सप्लायर')),
        companyName: String(p.companyName || p.supplierName || ''),
        supplierPhone: normalizePhone(p.supplierPhone || ''),
        invoiceNumber: String(p.invoiceNumber || p.billNo || `INV-${2001 + idx}`),
        purchaseDate: String(p.date || todayIso).slice(0, 10),
        expectedDeliveryDate: p.expectedDeliveryDate || '',
        items: [line],
        transportPaise: 0,
        extraExpensePaise: 0,
        subtotalPaise: fin.subtotalPaise,
        totalDiscountPaise: fin.totalDiscountPaise,
        totalGstPaise: fin.totalGstPaise,
        grandTotalPaise: totalP,
        paidPaise: paidP,
        payments:
          paidP > 0
            ? [
                {
                  id: `init-pay-${p.id || idx}`,
                  date: String(p.date || todayIso).slice(0, 10),
                  mode: 'UPI',
                  amountPaise: paidP,
                  reference: p.purchaseNo || '',
                },
              ]
            : [],
        status: p.status === 'Cancelled' ? 'Cancelled' : 'Active',
        updatedAt: todayIso,
      };
    });
  }, [contextPurchases, todayIso, t]);

  const [purchases, setPurchases] = useState<PurchaseRecord[]>(initialPurchases);
  const [suppliers, setSuppliers] = useState<SupplierProfile[]>(() => {
    const map = new Map<string, SupplierProfile>();
    for (const pr of initialPurchases) {
      if (!map.has(pr.supplierId)) {
        map.set(pr.supplierId, {
          id: pr.supplierId,
          name: pr.supplierName,
          companyName: pr.companyName || pr.supplierName,
          phone: pr.supplierPhone,
        });
      }
    }
    return Array.from(map.values());
  });

  // Tabs & Search/Filters
  const [activeTab, setActiveTab] = useState<PurchaseTab>('purchases');
  const [searchText, setSearchText] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentState>('all');
  const [stockFilter, setStockFilter] = useState<'all' | StockState>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const [notice, setNotice] = useState('');

  // New / Edit Purchase Form
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [isNewSupplier, setIsNewSupplier] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [supplierNameInput, setSupplierNameInput] = useState('');
  const [companyNameInput, setCompanyNameInput] = useState('');
  const [supplierPhoneInput, setSupplierPhoneInput] = useState('');
  const [invoiceNoInput, setInvoiceNoInput] = useState('');
  const [purchaseDateInput, setPurchaseDateInput] = useState(todayIso);

  const [lines, setLines] = useState<PurchaseLineItem[]>([makeBlankLine(0)]);
  const [pickerLineId, setPickerLineId] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  // Quick product inside purchase
  const [quickProdOpen, setQuickProdOpen] = useState(false);
  const [quickProdName, setQuickProdName] = useState('');
  const [quickProdBrand, setQuickProdBrand] = useState('');
  const [quickProdSellRs, setQuickProdSellRs] = useState('');

  // Financials & Payment
  const [transportRsInput, setTransportRsInput] = useState('0');
  const [extraExpenseRsInput, setExtraExpenseRsInput] = useState('0');
  const [initialPaidRsInput, setInitialPaidRsInput] = useState('0');
  const [payModeInput, setPayModeInput] = useState<'Cash' | 'UPI' | 'Bank Transfer' | 'Other'>('UPI');
  const [payRefInput, setPayRefInput] = useState('');

  // Detail & Payment Modals
  const [detailPurchaseId, setDetailPurchaseId] = useState<string | null>(null);
  const [receiveDraftQty, setReceiveDraftQty] = useState<Record<string, string>>({});
  const [addPayModalPurchaseId, setAddPayModalPurchaseId] = useState<string | null>(null);
  const [addPayAmountRs, setAddPayAmountRs] = useState('');
  const [addPayMode, setAddPayMode] = useState<'Cash' | 'UPI' | 'Bank Transfer' | 'Other'>('UPI');
  const [addPayRef, setAddPayRef] = useState('');
  const [addPayError, setAddPayError] = useState('');

  // Supplier Add/Edit Modal
  const [supModalOpen, setSupModalOpen] = useState(false);
  const [editingSupId, setEditingSupId] = useState<string | null>(null);
  const [supNameField, setSupNameField] = useState('');
  const [supCompanyField, setSupCompanyField] = useState('');
  const [supPhoneField, setSupPhoneField] = useState('');
  const [supError, setSupError] = useState('');

  useEffect(() => {
    if (!notice) return;
    const tm = setTimeout(() => setNotice(''), 2800);
    return () => clearTimeout(tm);
  }, [notice]);

  const activePurchases = useMemo(
    () => purchases.filter((p) => p.status !== 'Cancelled'),
    [purchases]
  );

  const summaryCards = useMemo(() => {
    let monthPurchasePaise = 0;
    let totalReceivedQty = 0;
    let totalPendingPaymentPaise = 0;
    let totalPendingStockQty = 0;

    for (const p of activePurchases) {
      const fin = computePurchaseFinancials(
        p.items,
        p.transportPaise,
        p.extraExpensePaise
      );
      if (p.purchaseDate.startsWith(monthPrefix)) {
        monthPurchasePaise += p.grandTotalPaise;
      }
      totalReceivedQty += fin.receivedUnits;
      totalPendingPaymentPaise += Math.max(0, p.grandTotalPaise - p.paidPaise);
      totalPendingStockQty += fin.pendingUnits;
    }

    return {
      monthPurchasePaise,
      totalReceivedQty,
      totalPendingPaymentPaise,
      totalPendingStockQty,
    };
  }, [activePurchases, monthPrefix]);

  const supplierRollups = useMemo(() => {
    return suppliers.map((sup) => {
      const supPurchases = activePurchases.filter(
        (p) =>
          p.supplierId === sup.id ||
          p.supplierName.toLowerCase() === sup.name.toLowerCase()
      );
      const totalPurchasesPaise = supPurchases.reduce((s, p) => s + p.grandTotalPaise, 0);
      const totalPaymentsPaise = supPurchases.reduce((s, p) => s + p.paidPaise, 0);
      const outstandingPaise = Math.max(0, totalPurchasesPaise - totalPaymentsPaise);
      let lastDate = '';
      for (const p of supPurchases) {
        if (p.purchaseDate > lastDate) lastDate = p.purchaseDate;
      }
      return {
        supplier: sup,
        totalPurchasesPaise,
        totalPaymentsPaise,
        outstandingPaise,
        lastPurchaseDate: lastDate || '-',
      };
    });
  }, [suppliers, activePurchases]);

  const allPaymentRows = useMemo(() => {
    const out: {
      id: string;
      purchaseId: string;
      invoiceNumber: string;
      supplierName: string;
      date: string;
      mode: string;
      reference: string;
      amountPaise: number;
    }[] = [];

    for (const p of activePurchases) {
      for (const pay of p.payments) {
        out.push({
          id: pay.id,
          purchaseId: p.purchaseId,
          invoiceNumber: p.invoiceNumber,
          supplierName: p.supplierName,
          date: pay.date,
          mode: pay.mode,
          reference: pay.reference || '-',
          amountPaise: pay.amountPaise,
        });
      }
    }
    return out.sort((a, b) => b.date.localeCompare(a.date));
  }, [activePurchases]);

  const filteredPurchases = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return activePurchases.filter((p) => {
      if (paymentFilter !== 'all' && getPaymentState(p) !== paymentFilter) return false;
      if (stockFilter !== 'all' && getStockState(p) !== stockFilter) return false;
      if (q) {
        const idHit = p.purchaseId.toLowerCase().includes(q);
        const invHit = p.invoiceNumber.toLowerCase().includes(q);
        const supHit =
          p.supplierName.toLowerCase().includes(q) ||
          p.companyName.toLowerCase().includes(q);
        if (!idHit && !invHit && !supHit) return false;
      }
      return true;
    });
  }, [activePurchases, paymentFilter, stockFilter, searchText]);

  const totalPages = Math.max(1, Math.ceil(filteredPurchases.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedPurchases = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredPurchases.slice(start, start + pageSize);
  }, [filteredPurchases, safePage]);

  const applyInventoryDelta = (
    productId: string | undefined,
    productName: string,
    delta: number,
    reason: string
  ) => {
    if (!delta) return;
    if (delta > 0 && typeof restockProduct === 'function' && productId) {
      restockProduct(productId, delta);
      return;
    }
    if (typeof adjustStock === 'function') {
      adjustStock(productId || productName, delta, reason);
    }
  };

  const openNewPurchaseModal = () => {
    setEditingId(null);
    setFormError('');
    setQuickProdOpen(false);
    const firstSup = suppliers[0];
    setIsNewSupplier(!firstSup);
    setSelectedSupplierId(firstSup?.id || '');
    setSupplierNameInput(firstSup?.name || '');
    setCompanyNameInput(firstSup?.companyName || '');
    setSupplierPhoneInput(firstSup?.phone || '');
    setInvoiceNoInput(`INV-${String(purchases.length + 101).padStart(4, '0')}`);
    setPurchaseDateInput(todayIso);
    setLines([makeBlankLine(0)]);
    setTransportRsInput('0');
    setExtraExpenseRsInput('0');
    setInitialPaidRsInput('0');
    setPayModeInput('UPI');
    setPayRefInput('');
    setFormOpen(true);
  };

  const openEditPurchaseModal = (p: PurchaseRecord) => {
    setEditingId(p.id);
    setFormError('');
    setQuickProdOpen(false);
    setIsNewSupplier(false);
    setSelectedSupplierId(p.supplierId);
    setSupplierNameInput(p.supplierName);
    setCompanyNameInput(p.companyName);
    setSupplierPhoneInput(p.supplierPhone);
    setInvoiceNoInput(p.invoiceNumber);
    setPurchaseDateInput(p.purchaseDate);
    setLines(p.items.map((ln, idx) => ({ ...ln, id: ln.id || `edit-ln-${idx}` })));
    setTransportRsInput(String(Math.round(p.transportPaise / 100)));
    setExtraExpenseRsInput(String(Math.round(p.extraExpensePaise / 100)));
    setInitialPaidRsInput(String((p.paidPaise / 100).toFixed(2).replace(/\.00$/, '')));
    setPayModeInput(p.payments[0]?.mode || 'UPI');
    setPayRefInput(p.payments[0]?.reference || '');
    setFormOpen(true);
  };

  const liveFormFinancials = useMemo(() => {
    const trP = Math.round(Math.max(0, Number(transportRsInput || 0)) * 100);
    const exP = Math.round(Math.max(0, Number(extraExpenseRsInput || 0)) * 100);
    return computePurchaseFinancials(lines, trP, exP);
  }, [lines, transportRsInput, extraExpenseRsInput]);

  const handleQuickCreateProduct = () => {
    const cleanName = quickProdName.trim();
    const sellRs = Number(quickProdSellRs);
    if (!cleanName || !Number.isFinite(sellRs) || sellRs <= 0) return;

    const rateRs =
      Number((lines[0]?.purchaseRatePaise || 0) / 100) || Math.round(sellRs * 0.75);
    const photo = getAutoProductPhoto(cleanName, 'wiring');

    if (typeof addNewProduct === 'function') {
      addNewProduct({
        name: cleanName,
        brand: quickProdBrand.trim() || 'Generic',
        imageUri: photo,
        category: 'wiring',
        costRupees: rateRs,
        sellRupees: sellRs,
        openingStock: 0,
        unit: 'Piece',
      });
    }

    setLines((prev) => [
      ...prev,
      {
        id: `qline-${Date.now()}`,
        productName: cleanName,
        brand: quickProdBrand.trim() || 'Generic',
        category: 'wiring',
        unit: 'Piece',
        orderedQty: 1,
        receivedQty: 1,
        purchaseRatePaise: Math.round(rateRs * 100),
        gstPct: 18,
        discountPaise: 0,
        imageUri: photo,
      },
    ]);

    setQuickProdName('');
    setQuickProdBrand('');
    setQuickProdSellRs('');
    setQuickProdOpen(false);
    setNotice(t('Product added.', 'प्रोडक्ट जुड़ गया।'));
  };

  const handleSavePurchase = () => {
    if (isSaving) return;
    setFormError('');

    const cleanSupName = isNewSupplier
      ? supplierNameInput.trim()
      : (
          suppliers.find((s) => s.id === selectedSupplierId)?.name ||
          supplierNameInput
        ).trim();
    const cleanCompany = (
      companyNameInput ||
      suppliers.find((s) => s.id === selectedSupplierId)?.companyName ||
      cleanSupName
    ).trim();
    const supPhoneDigits = normalizePhone(
      supplierPhoneInput ||
        suppliers.find((s) => s.id === selectedSupplierId)?.phone ||
        ''
    );

    if (!cleanSupName) {
      setFormError(t('Supplier Name is required.', 'सप्लायर का नाम ज़रूरी है।'));
      return;
    }

    const validLines = lines.filter((l) => l.productName.trim().length > 0);
    if (validLines.length === 0) {
      setFormError(t('Add at least one product.', 'कम से कम एक प्रोडक्ट जोड़ें।'));
      return;
    }

    for (const ln of validLines) {
      if (Number(ln.receivedQty) > Number(ln.orderedQty)) {
        setFormError(
          t(
            `Received qty for "${ln.productName}" cannot exceed ordered qty.`,
            `"${ln.productName}" की प्राप्त मात्रा ऑर्डर मात्रा से अधिक नहीं हो सकती।`
          )
        );
        return;
      }
    }

    const trPaise = Math.round(Math.max(0, Number(transportRsInput || 0)) * 100);
    const exPaise = Math.round(Math.max(0, Number(extraExpenseRsInput || 0)) * 100);
    const fin = computePurchaseFinancials(validLines, trPaise, exPaise);
    const paidInputPaise = Math.round(Math.max(0, Number(initialPaidRsInput || 0)) * 100);

    if (paidInputPaise > fin.grandTotalPaise) {
      setFormError(
        t(
          `Paid amount cannot exceed Grand Total (${formatInr(fin.grandTotalPaise)}).`,
          `भुगतान कुल बिल (${formatInr(fin.grandTotalPaise)}) से अधिक नहीं हो सकता।`
        )
      );
      return;
    }

    setIsSaving(true);
    try {
      let resolvedSupId = selectedSupplierId;
      const existingSup = suppliers.find(
        (s) =>
          (supPhoneDigits && normalizePhone(s.phone) === supPhoneDigits) ||
          s.name.toLowerCase() === cleanSupName.toLowerCase()
      );

      if (existingSup) {
        resolvedSupId = existingSup.id;
        setSuppliers((prev) =>
          prev.map((s) =>
            s.id === existingSup.id
              ? {
                  ...s,
                  name: cleanSupName,
                  companyName: cleanCompany || s.companyName,
                  phone: supPhoneDigits || s.phone,
                }
              : s
          )
        );
      } else {
        resolvedSupId = `sup-${Date.now()}`;
        setSuppliers((prev) => [
          {
            id: resolvedSupId,
            name: cleanSupName,
            companyName: cleanCompany || cleanSupName,
            phone: supPhoneDigits,
          },
          ...prev,
        ]);
      }

      if (editingId) {
        const prevRec = purchases.find((p) => p.id === editingId);
        if (prevRec) {
          const prevMap: Record<string, { qty: number; productId?: string; name: string }> = {};
          for (const oldLn of prevRec.items) {
            const k = oldLn.productId || oldLn.productName.toLowerCase();
            prevMap[k] = {
              qty: (prevMap[k]?.qty || 0) + Number(oldLn.receivedQty || 0),
              productId: oldLn.productId,
              name: oldLn.productName,
            };
          }

          const nextMap: Record<string, { qty: number; productId?: string; name: string }> = {};
          for (const newLn of validLines) {
            const k = newLn.productId || newLn.productName.toLowerCase();
            nextMap[k] = {
              qty: (nextMap[k]?.qty || 0) + Number(newLn.receivedQty || 0),
              productId: newLn.productId,
              name: newLn.productName,
            };
          }

          for (const k of new Set([...Object.keys(prevMap), ...Object.keys(nextMap)])) {
            const diff = (nextMap[k]?.qty || 0) - (prevMap[k]?.qty || 0);
            if (diff !== 0) {
              applyInventoryDelta(
                nextMap[k]?.productId || prevMap[k]?.productId,
                nextMap[k]?.name || prevMap[k]?.name || k,
                diff,
                `Edit ${prevRec.purchaseId}`
              );
            }
          }

          setPurchases((prev) =>
            prev.map((p) =>
              p.id === editingId
                ? {
                    ...p,
                    supplierId: resolvedSupId,
                    supplierName: cleanSupName,
                    companyName: cleanCompany || cleanSupName,
                    supplierPhone: supPhoneDigits,
                    invoiceNumber: invoiceNoInput.trim() || p.invoiceNumber,
                    purchaseDate: purchaseDateInput || todayIso,
                    items: validLines,
                    transportPaise: trPaise,
                    extraExpensePaise: exPaise,
                    subtotalPaise: fin.subtotalPaise,
                    totalDiscountPaise: fin.totalDiscountPaise,
                    totalGstPaise: fin.totalGstPaise,
                    grandTotalPaise: fin.grandTotalPaise,
                    paidPaise: paidInputPaise,
                    updatedAt: todayIso,
                  }
                : p
            )
          );
          setNotice(t('Purchase updated.', 'खरीद अपडेट हो गई।'));
        }
      } else {
        const newPurId = `PUR-${String(purchases.length + 1001)}`;
        const newRecord: PurchaseRecord = {
          id: `pur-${Date.now()}`,
          purchaseId: newPurId,
          supplierId: resolvedSupId,
          supplierName: cleanSupName,
          companyName: cleanCompany || cleanSupName,
          supplierPhone: supPhoneDigits,
          invoiceNumber:
            invoiceNoInput.trim() ||
            `INV-${String(purchases.length + 101).padStart(4, '0')}`,
          purchaseDate: purchaseDateInput || todayIso,
          items: validLines,
          transportPaise: trPaise,
          extraExpensePaise: exPaise,
          subtotalPaise: fin.subtotalPaise,
          totalDiscountPaise: fin.totalDiscountPaise,
          totalGstPaise: fin.totalGstPaise,
          grandTotalPaise: fin.grandTotalPaise,
          paidPaise: paidInputPaise,
          payments:
            paidInputPaise > 0
              ? [
                  {
                    id: `pay-${Date.now()}`,
                    date: purchaseDateInput || todayIso,
                    mode: payModeInput,
                    amountPaise: paidInputPaise,
                    reference: payRefInput.trim() || newPurId,
                  },
                ]
              : [],
          status: 'Active',
          updatedAt: todayIso,
        };

        for (const ln of validLines) {
          if (ln.receivedQty > 0) {
            applyInventoryDelta(
              ln.productId,
              ln.productName,
              ln.receivedQty,
              `Purchase ${newPurId}`
            );
          }
        }

        setPurchases((prev) => [newRecord, ...prev]);
        setNotice(t('Purchase saved.', 'खरीद सेव हो गई।'));
      }

      setFormOpen(false);
      setEditingId(null);
    } finally {
      setIsSaving(false);
    }
  };

  const detailPurchase = useMemo(
    () => purchases.find((p) => p.id === detailPurchaseId) || null,
    [purchases, detailPurchaseId]
  );

  const openDetailModal = (p: PurchaseRecord) => {
    setDetailPurchaseId(p.id);
    const map: Record<string, string> = {};
    for (const ln of p.items) {
      map[ln.id] = String(Math.max(0, ln.orderedQty - ln.receivedQty));
    }
    setReceiveDraftQty(map);
  };

  const handleReceivePendingStock = () => {
    if (!detailPurchase) return;
    let added = 0;
    const updatedItems = detailPurchase.items.map((ln) => {
      const pending = Math.max(0, ln.orderedQty - ln.receivedQty);
      const addNow = Math.max(
        0,
        Math.min(pending, Number(receiveDraftQty[ln.id] || 0))
      );
      if (addNow > 0) {
        added += addNow;
        applyInventoryDelta(
          ln.productId,
          ln.productName,
          addNow,
          `Received ${detailPurchase.purchaseId}`
        );
      }
      return { ...ln, receivedQty: ln.receivedQty + addNow };
    });

    if (added <= 0) return;
    setPurchases((prev) =>
      prev.map((p) =>
        p.id === detailPurchase.id
          ? { ...p, items: updatedItems, updatedAt: todayIso }
          : p
      )
    );
    setNotice(`${added} ${t('units received into stock.', 'यूनिट स्टॉक में जुड़े।')}`);
  };

  const handleRecordPayment = () => {
    const target = purchases.find((p) => p.id === addPayModalPurchaseId);
    if (!target) return;
    const duePaise = Math.max(0, target.grandTotalPaise - target.paidPaise);
    const amtRs = Number(addPayAmountRs);

    if (!Number.isFinite(amtRs) || amtRs <= 0) {
      setAddPayError(t('Enter an amount above ₹0.', '₹0 से अधिक राशि डालें।'));
      return;
    }
    const amtPaise = Math.round(amtRs * 100);
    if (amtPaise > duePaise + 1) {
      setAddPayError(
        t(
          `Cannot exceed due (${formatInr(duePaise)}).`,
          `बकाया (${formatInr(duePaise)}) से अधिक नहीं हो सकता।`
        )
      );
      return;
    }

    const capped = Math.min(amtPaise, duePaise);
    setPurchases((prev) =>
      prev.map((p) =>
        p.id === target.id
          ? {
              ...p,
              paidPaise: p.paidPaise + capped,
              payments: [
                {
                  id: `pay-${Date.now()}`,
                  date: todayIso,
                  mode: addPayMode,
                  amountPaise: capped,
                  reference: addPayRef.trim() || target.purchaseId,
                },
                ...p.payments,
              ],
              updatedAt: todayIso,
            }
          : p
      )
    );
    setAddPayModalPurchaseId(null);
    setAddPayError('');
    setNotice(t('Payment recorded.', 'भुगतान दर्ज हो गया।'));
  };

  const handleSaveSupplier = () => {
    const cleanName = supNameField.trim();
    const ph = normalizePhone(supPhoneField);
    if (!cleanName) {
      setSupError(t('Name is required.', 'नाम ज़रूरी है।'));
      return;
    }
    if (editingSupId) {
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === editingSupId
            ? { ...s, name: cleanName, companyName: supCompanyField.trim() || cleanName, phone: ph }
            : s
        )
      );
    } else {
      setSuppliers((prev) => [
        { id: `sup-${Date.now()}`, name: cleanName, companyName: supCompanyField.trim() || cleanName, phone: ph },
        ...prev,
      ]);
    }
    setSupModalOpen(false);
    setNotice(t('Supplier saved.', 'सप्लायर सेव हो गया।'));
  };

  const payColor = (st: PaymentState) =>
    st === 'Paid' ? palette.green : st === 'Partial' ? palette.orange : palette.red;

  const stockColor = (st: StockState) =>
    st === 'Received' ? palette.green : st === 'Partially Received' ? palette.orange : palette.muted;

  return (
    <View style={styles.rootStack}>
      {!!notice && (
        <View style={[styles.noticeBanner, { backgroundColor: palette.greenTint, borderColor: palette.green }]}>
          <Check size={15} color={palette.green} />
          <Text style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}>{notice}</Text>
        </View>
      )}

      {/* Tabs + New Purchase Button */}
      <View style={styles.topBarRow}>
        <View style={styles.tabsRow}>
          {(
            [
              { id: 'purchases', label: t('All Purchases', 'सभी खरीद') },
              { id: 'suppliers', label: t('Suppliers', 'सप्लायर') },
              { id: 'payments', label: t('Payments', 'भुगतान') },
            ] as { id: PurchaseTab; label: string }[]
          ).map((tb) => {
            const active = activeTab === tb.id;
            return (
              <TouchableOpacity
                key={tb.id}
                style={[
                  styles.navTabBtn,
                  {
                    backgroundColor: active ? palette.blue : palette.card,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => setActiveTab(tb.id)}
              >
                <Text style={{ color: active ? '#FFFFFF' : palette.text, fontSize: 13, fontWeight: '600' }}>
                  {tb.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: palette.blue }]} onPress={openNewPurchaseModal}>
          <Plus size={16} color="#FFFFFF" />
          <Text style={styles.primaryBtnLabel}>{t('New Purchase', 'नई खरीद')}</Text>
        </TouchableOpacity>
      </View>

      {/* 4 Summary Cards */}
      <View style={styles.fourCardsGrid}>
        <TouchableOpacity
          style={[styles.kpiCard, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => setActiveTab('purchases')}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiTitle, { color: palette.muted }]}>{t('Total Purchases', 'कुल खरीद')}</Text>
            <View style={[styles.iconBox, { backgroundColor: palette.blueTint }]}>
              <ShoppingCart size={16} color={palette.blue} />
            </View>
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>{formatInr(summaryCards.monthPurchasePaise)}</Text>
          <Text style={[styles.kpiSub, { color: palette.muted }]}>{t('This month', 'इस महीने')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.kpiCard, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => {
            setActiveTab('purchases');
            setStockFilter('Received');
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiTitle, { color: palette.muted }]}>{t('Items Purchased', 'खरीदे गए आइटम')}</Text>
            <View style={[styles.iconBox, { backgroundColor: palette.greenTint }]}>
              <PackageCheck size={16} color={palette.green} />
            </View>
          </View>
          <Text style={[styles.kpiVal, { color: palette.green }]}>{summaryCards.totalReceivedQty}</Text>
          <Text style={[styles.kpiSub, { color: palette.muted }]}>{t('Received units', 'प्राप्त यूनिट')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.kpiCard, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => {
            setActiveTab('purchases');
            setPaymentFilter('Unpaid');
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiTitle, { color: palette.muted }]}>{t('Pending Payments', 'बाकी भुगतान')}</Text>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(220, 38, 38, 0.10)' }]}>
              <Wallet size={16} color={palette.red} />
            </View>
          </View>
          <Text style={[styles.kpiVal, { color: palette.red }]}>{formatInr(summaryCards.totalPendingPaymentPaise)}</Text>
          <Text style={[styles.kpiSub, { color: palette.muted }]}>{t('Supplier due', 'सप्लायर बकाया')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.kpiCard, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={() => {
            setActiveTab('purchases');
            setStockFilter('Partially Received');
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiTitle, { color: palette.muted }]}>{t('Pending Stock', 'बाकी स्टॉक')}</Text>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(217, 119, 6, 0.12)' }]}>
              <Clock size={16} color={palette.orange} />
            </View>
          </View>
          <Text style={[styles.kpiVal, { color: palette.orange }]}>{summaryCards.totalPendingStockQty}</Text>
          <Text style={[styles.kpiSub, { color: palette.muted }]}>{t('Yet to receive', 'आना बाकी')}</Text>
        </TouchableOpacity>
      </View>

      {/* TAB 1: ALL PURCHASES */}
      {activeTab === 'purchases' && (
        <>
          <View style={[styles.filterCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <View style={styles.searchRow}>
              <View style={[styles.searchBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                <Search size={16} color={palette.muted} />
                <TextInput
                  style={[styles.searchInput, { color: palette.text }]}
                  placeholder={t('Search Purchase ID, invoice or supplier...', 'Purchase ID, बिल नंबर या सप्लायर खोजें...')}
                  placeholderTextColor={palette.muted}
                  value={searchText}
                  onChangeText={(txt) => {
                    setSearchText(txt);
                    setPage(1);
                  }}
                />
              </View>

              <TouchableOpacity
                style={[styles.resetChip, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                onPress={() => {
                  setSearchText('');
                  setPaymentFilter('all');
                  setStockFilter('all');
                  setPage(1);
                }}
              >
                <RotateCcw size={13} color={palette.muted} />
                <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '600' }}>{t('Reset', 'रीसेट')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filterPillsWrap}>
              {(['all', 'Paid', 'Partial', 'Unpaid'] as const).map((pf) => {
                const active = paymentFilter === pf;
                return (
                  <TouchableOpacity
                    key={pf}
                    style={[styles.chip, { backgroundColor: active ? palette.blue : palette.cardSub, borderColor: active ? palette.blue : palette.border }]}
                    onPress={() => {
                      setPaymentFilter(pf);
                      setPage(1);
                    }}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '600' }}>
                      {pf === 'all' ? t('All Pay', 'सभी भुगतान') : pf}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {(['all', 'Received', 'Partially Received', 'Pending'] as const).map((sf) => {
                const active = stockFilter === sf;
                return (
                  <TouchableOpacity
                    key={sf}
                    style={[styles.chip, { backgroundColor: active ? palette.blueTint : palette.cardSub, borderColor: active ? palette.blue : palette.border }]}
                    onPress={() => {
                      setStockFilter(sf);
                      setPage(1);
                    }}
                  >
                    <Text style={{ color: active ? palette.blue : palette.text, fontSize: 12, fontWeight: '600' }}>
                      {sf === 'all' ? t('All Stock', 'सभी स्टॉक') : sf}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {paginatedPurchases.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <ShoppingCart size={30} color={palette.muted} />
              <Text style={[styles.emptyTitle, { color: palette.text }]}>{t('No purchases yet', 'अभी कोई खरीद नहीं है')}</Text>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Click New Purchase to record goods from a supplier.', 'सप्लायर से खरीद दर्ज करने के लिए New Purchase दबाएं।')}
              </Text>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: palette.blue, marginTop: 6 }]} onPress={openNewPurchaseModal}>
                <Plus size={15} color="#FFFFFF" />
                <Text style={styles.primaryBtnLabel}>{t('New Purchase', 'नई खरीद')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={[styles.tableCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <View style={[styles.tableHead, { backgroundColor: palette.cardSub, borderBottomColor: palette.border }]}>
                  <Text style={[styles.thLbl, { width: 105, color: palette.muted }]}>{t('Purchase ID', 'खरीद ID')}</Text>
                  <Text style={[styles.thLbl, { width: 155, color: palette.muted }]}>{t('Supplier', 'सप्लायर')}</Text>
                  <Text style={[styles.thLbl, { width: 115, color: palette.muted }]}>{t('Invoice No', 'बिल नंबर')}</Text>
                  <Text style={[styles.thLbl, { width: 105, color: palette.muted }]}>{t('Date', 'तारीख')}</Text>
                  <Text style={[styles.thLbl, { width: 75, color: palette.muted, textAlign: 'right' }]}>{t('Items', 'आइटम')}</Text>
                  <Text style={[styles.thLbl, { width: 115, color: palette.muted, textAlign: 'right' }]}>{t('Grand Total', 'कुल राशि')}</Text>
                  <Text style={[styles.thLbl, { width: 105, color: palette.muted, textAlign: 'right' }]}>{t('Paid', 'जमा')}</Text>
                  <Text style={[styles.thLbl, { width: 110, color: palette.muted, textAlign: 'right' }]}>{t('Due', 'बाकी')}</Text>
                  <Text style={[styles.thLbl, { width: 130, color: palette.muted }]}>{t('Stock Status', 'स्टॉक स्थिति')}</Text>
                  <Text style={[styles.thLbl, { width: 95, color: palette.muted }]}>{t('Pay Status', 'भुगतान')}</Text>
                  <Text style={[styles.thLbl, { width: 150, color: palette.muted, textAlign: 'right' }]}>{t('Actions', 'कार्रवाई')}</Text>
                </View>

                {paginatedPurchases.map((p, idx) => {
                  const dueP = Math.max(0, p.grandTotalPaise - p.paidPaise);
                  const pState = getPaymentState(p);
                  const sState = getStockState(p);
                  const totalQty = p.items.reduce((s, l) => s + l.orderedQty, 0);
                  const isLast = idx === paginatedPurchases.length - 1;

                  return (
                    <View key={p.id} style={[styles.tableRow, !isLast && { borderBottomWidth: 1, borderBottomColor: palette.border }]}>
                      <TouchableOpacity style={{ width: 105 }} onPress={() => openDetailModal(p)}>
                        <Text style={{ color: palette.blue, fontSize: 12.5, fontWeight: '700' }}>{p.purchaseId}</Text>
                      </TouchableOpacity>
                      <Text numberOfLines={1} style={[styles.semiTxt, { width: 155, color: palette.text }]}>{p.supplierName}</Text>
                      <Text numberOfLines={1} style={[styles.tdTxt, { width: 115, color: palette.muted }]}>{p.invoiceNumber}</Text>
                      <Text style={[styles.mutedTxt, { width: 105, color: palette.muted }]}>{p.purchaseDate}</Text>
                      <Text style={[styles.tdTxt, { width: 75, color: palette.text, textAlign: 'right' }]}>{totalQty}</Text>
                      <Text style={[styles.tdTxt, { width: 115, color: palette.text, textAlign: 'right', fontWeight: '700' }]}>{formatInr(p.grandTotalPaise)}</Text>
                      <Text style={[styles.tdTxt, { width: 105, color: palette.green, textAlign: 'right', fontWeight: '600' }]}>{formatInr(p.paidPaise)}</Text>
                      <Text style={[styles.tdTxt, { width: 110, color: dueP > 0 ? palette.red : palette.muted, textAlign: 'right', fontWeight: '700' }]}>{formatInr(dueP)}</Text>

                      <View style={{ width: 130 }}>
                        <View style={[styles.statusTag, { borderColor: stockColor(sState) }]}>
                          <Text style={{ color: stockColor(sState), fontSize: 11, fontWeight: '700' }}>{sState}</Text>
                        </View>
                      </View>

                      <View style={{ width: 95 }}>
                        <View style={[styles.statusTag, { borderColor: payColor(pState) }]}>
                          <Text style={{ color: payColor(pState), fontSize: 11, fontWeight: '700' }}>{pState}</Text>
                        </View>
                      </View>

                      <View style={[styles.rowActions, { width: 150 }]}>
                        <TouchableOpacity style={[styles.miniIconBtn, { borderColor: palette.border }]} onPress={() => openDetailModal(p)}>
                          <Eye size={14} color={palette.text} />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.miniIconBtn, { borderColor: palette.border }]} onPress={() => openEditPurchaseModal(p)}>
                          <Edit3 size={14} color={palette.blue} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.miniIconBtn, { borderColor: palette.border }]}
                          onPress={() => {
                            if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.print === 'function') {
                              window.print();
                            }
                            setNotice(`${t('Print ready', 'प्रिंट तैयार')}: ${p.purchaseId}`);
                          }}
                        >
                          <Printer size={14} color={palette.muted} />
                        </TouchableOpacity>
                        {dueP > 0 && (
                          <TouchableOpacity
                            style={[styles.miniIconBtn, { borderColor: palette.green }]}
                            onPress={() => {
                              setAddPayModalPurchaseId(p.id);
                              setAddPayAmountRs(String((dueP / 100).toFixed(2).replace(/\.00$/, '')));
                              setAddPayRef(p.purchaseId);
                              setAddPayError('');
                            }}
                          >
                            <CreditCard size={14} color={palette.green} />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          )}

          {filteredPurchases.length > 0 && (
            <View style={styles.paginationRow}>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Page', 'पेज')} {safePage}/{totalPages} • {filteredPurchases.length} {t('records', 'रिकॉर्ड')}
              </Text>
              <View style={styles.inlineGap8}>
                <TouchableOpacity
                  disabled={safePage <= 1}
                  style={[styles.chip, { backgroundColor: palette.card, borderColor: palette.border, opacity: safePage <= 1 ? 0.5 : 1 }]}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>{t('Prev', 'पिछला')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={safePage >= totalPages}
                  style={[styles.chip, { backgroundColor: palette.card, borderColor: palette.border, opacity: safePage >= totalPages ? 0.5 : 1 }]}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>{t('Next', 'अगला')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </>
      )}

      {/* TAB 2: SUPPLIERS */}
      {activeTab === 'suppliers' && (
        <View style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionHeading, { color: palette.text }]}>
              {t('Suppliers', 'सप्लायर')} ({supplierRollups.length})
            </Text>
            <TouchableOpacity
              style={[styles.secondaryBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
              onPress={() => {
                setEditingSupId(null);
                setSupNameField('');
                setSupCompanyField('');
                setSupPhoneField('');
                setSupError('');
                setSupModalOpen(true);
              }}
            >
              <Plus size={14} color={palette.blue} />
              <Text style={{ color: palette.blue, fontSize: 12.5, fontWeight: '700' }}>{t('Add Supplier', 'सप्लायर जोड़ें')}</Text>
            </TouchableOpacity>
          </View>

          {supplierRollups.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Building2 size={28} color={palette.muted} />
              <Text style={[styles.emptyTitle, { color: palette.text }]}>{t('No suppliers yet', 'अभी कोई सप्लायर नहीं है')}</Text>
            </View>
          ) : (
            supplierRollups.map(({ supplier, totalPurchasesPaise, totalPaymentsPaise, outstandingPaise, lastPurchaseDate }) => (
              <View key={supplier.id} style={[styles.supCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <View style={{ gap: 2, flex: 1, minWidth: 200 }}>
                  <Text style={[styles.semiTxt, { color: palette.text }]}>{supplier.name} • {supplier.companyName}</Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {supplier.phone || '-'} • {t('Last:', 'आखिरी:')} {lastPurchaseDate}
                  </Text>
                </View>

                <View style={styles.supStatsRow}>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Total:', 'कुल:')} <Text style={{ color: palette.text, fontWeight: '700' }}>{formatInr(totalPurchasesPaise)}</Text>
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Paid:', 'जमा:')} <Text style={{ color: palette.green, fontWeight: '700' }}>{formatInr(totalPaymentsPaise)}</Text>
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Due:', 'बाकी:')} <Text style={{ color: outstandingPaise > 0 ? palette.red : palette.green, fontWeight: '700' }}>{formatInr(outstandingPaise)}</Text>
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.miniIconBtn, { borderColor: palette.border }]}
                  onPress={() => {
                    setEditingSupId(supplier.id);
                    setSupNameField(supplier.name);
                    setSupCompanyField(supplier.companyName);
                    setSupPhoneField(supplier.phone);
                    setSupError('');
                    setSupModalOpen(true);
                  }}
                >
                  <Edit3 size={14} color={palette.blue} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {/* TAB 3: PAYMENTS */}
      {activeTab === 'payments' && (
        <View style={{ gap: 10 }}>
          {allPaymentRows.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text style={[styles.emptyTitle, { color: palette.text }]}>{t('No payments yet', 'अभी कोई भुगतान नहीं है')}</Text>
            </View>
          ) : (
            allPaymentRows.map((pay) => (
              <View key={pay.id} style={[styles.supCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <View style={{ gap: 2 }}>
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {pay.supplierName} • {pay.purchaseId} ({pay.invoiceNumber})
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {pay.date} • {pay.mode} • {pay.reference}
                  </Text>
                </View>
                <Text style={{ color: palette.green, fontSize: 14.5, fontWeight: '700' }}>{formatInr(pay.amountPaise)}</Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* NEW / EDIT PURCHASE MODAL */}
      <Modal visible={formOpen} transparent animationType="fade" onRequestClose={() => setFormOpen(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.formModal, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionHeading, { color: palette.text }]}>
                {editingId ? t('Edit Purchase', 'खरीद बदलें') : t('New Purchase', 'नई खरीद')}
              </Text>
              <TouchableOpacity onPress={() => setFormOpen(false)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 540 }} contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
              {/* 1. Supplier */}
              <View style={[styles.secBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.secTitle, { color: palette.text }]}>{t('1. Supplier', '1. सप्लायर')}</Text>
                  <TouchableOpacity
                    style={[styles.chip, { backgroundColor: palette.card, borderColor: palette.border }]}
                    onPress={() => {
                      setIsNewSupplier((n) => !n);
                      setSupplierNameInput('');
                      setCompanyNameInput('');
                      setSupplierPhoneInput('');
                    }}
                  >
                    <Text style={{ color: palette.blue, fontSize: 11.5, fontWeight: '600' }}>
                      {isNewSupplier ? t('Select Existing', 'पुराना चुनें') : t('+ New Supplier', '+ नया सप्लायर')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {!isNewSupplier && suppliers.length > 0 && (
                  <View style={styles.filterPillsWrap}>
                    {suppliers.map((s) => (
                      <TouchableOpacity
                        key={s.id}
                        style={[styles.chip, { backgroundColor: selectedSupplierId === s.id ? palette.blueTint : palette.card, borderColor: selectedSupplierId === s.id ? palette.blue : palette.border }]}
                        onPress={() => {
                          setSelectedSupplierId(s.id);
                          setSupplierNameInput(s.name);
                          setCompanyNameInput(s.companyName);
                          setSupplierPhoneInput(s.phone);
                        }}
                      >
                        <Text style={{ color: selectedSupplierId === s.id ? palette.blue : palette.text, fontSize: 12, fontWeight: '600' }}>
                          {s.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <View style={styles.twoCol}>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.text }]}>{t('Supplier Name *', 'सप्लायर नाम *')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      value={supplierNameInput}
                      onChangeText={setSupplierNameInput}
                    />
                  </View>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>{t('Company', 'कंपनी')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      value={companyNameInput}
                      onChangeText={setCompanyNameInput}
                    />
                  </View>
                </View>

                <View style={styles.threeCol}>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>{t('Phone', 'फ़ोन')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      keyboardType="phone-pad"
                      value={supplierPhoneInput}
                      onChangeText={(txt) => setSupplierPhoneInput(normalizePhone(txt))}
                    />
                  </View>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>{t('Invoice No.', 'बिल नंबर')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      value={invoiceNoInput}
                      onChangeText={setInvoiceNoInput}
                    />
                  </View>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>{t('Date', 'तारीख')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      value={purchaseDateInput}
                      onChangeText={setPurchaseDateInput}
                    />
                  </View>
                </View>
              </View>

              {/* 2. Products */}
              <View style={[styles.secBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.secTitle, { color: palette.text }]}>{t('2. Products', '2. सामान')}</Text>
                  <View style={styles.inlineGap8}>
                    <TouchableOpacity
                      style={[styles.chip, { backgroundColor: palette.card, borderColor: palette.border }]}
                      onPress={() => setQuickProdOpen((o) => !o)}
                    >
                      <Text style={{ color: palette.blue, fontSize: 11.5, fontWeight: '600' }}>{t('+ New Item', '+ नया आइटम')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.chip, { backgroundColor: palette.blue, borderColor: palette.blue }]}
                      onPress={() => setLines((prev) => [...prev, makeBlankLine(prev.length)])}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '600' }}>{t('+ Add Row', '+ लाइन जोड़ें')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {quickProdOpen && (
                  <View style={[styles.lineCard, { backgroundColor: palette.card, borderColor: palette.blue }]}>
                    <View style={styles.threeCol}>
                      <TextInput
                        style={[styles.input42, styles.colField, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Item Name *', 'नाम *')}
                        placeholderTextColor={palette.muted}
                        value={quickProdName}
                        onChangeText={setQuickProdName}
                      />
                      <TextInput
                        style={[styles.input42, styles.colField, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Brand', 'ब्रांड')}
                        placeholderTextColor={palette.muted}
                        value={quickProdBrand}
                        onChangeText={setQuickProdBrand}
                      />
                      <TextInput
                        style={[styles.input42, styles.colField, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Sell ₹ *', 'बिक्री ₹ *')}
                        placeholderTextColor={palette.muted}
                        keyboardType="numeric"
                        value={quickProdSellRs}
                        onChangeText={setQuickProdSellRs}
                      />
                    </View>
                    <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: palette.blue, height: 34 }]} onPress={handleQuickCreateProduct}>
                      <Text style={styles.primaryBtnLabel}>{t('Add Item', 'जोड़ें')}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {lines.map((ln, idx) => {
                  const lt = computeLineTotals(ln);
                  const picking = pickerLineId === ln.id;
                  return (
                    <View key={ln.id} style={[styles.lineCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.semiTxt, { color: palette.text }]}>#{idx + 1}</Text>
                        <View style={styles.inlineGap8}>
                          <TouchableOpacity
                            style={[styles.chip, { backgroundColor: palette.blueTint, borderColor: palette.blue }]}
                            onPress={() => {
                              setPickerLineId(picking ? null : ln.id);
                              setPickerQuery('');
                            }}
                          >
                            <Text style={{ color: palette.blue, fontSize: 11.5, fontWeight: '600' }}>{t('Catalog', 'कैटलॉग')}</Text>
                          </TouchableOpacity>
                          {lines.length > 1 && (
                            <TouchableOpacity onPress={() => setLines((prev) => prev.filter((x) => x.id !== ln.id))}>
                              <Trash2 size={15} color={palette.red} />
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>

                      {picking && (
                        <View style={[styles.lineCard, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                          <TextInput
                            style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                            placeholder={t('Search catalog...', 'कैटलॉग खोजें...')}
                            placeholderTextColor={palette.muted}
                            value={pickerQuery}
                            onChangeText={setPickerQuery}
                          />
                          <ScrollView style={{ maxHeight: 110 }}>
                            {safeCatalogItems
                              .filter((it) => String(it.name || '').toLowerCase().includes(pickerQuery.trim().toLowerCase()))
                              .slice(0, 6)
                              .map((it) => (
                                <TouchableOpacity
                                  key={it.id}
                                  style={styles.pickerRow}
                                  onPress={() => {
                                    setLines((prev) =>
                                      prev.map((x) =>
                                        x.id === ln.id
                                          ? {
                                              ...x,
                                              productId: String(it.id),
                                              productName: String(it.name || ''),
                                              brand: String(it.brand || 'Generic'),
                                              unit: String(it.unit || 'Piece'),
                                              purchaseRatePaise: Math.max(0, Number(it.costPricePaise || 0)),
                                              imageUri: it.imageUri || '',
                                            }
                                          : x
                                      )
                                    );
                                    setPickerLineId(null);
                                  }}
                                >
                                  <Text style={[styles.semiTxt, { color: palette.text }]}>{it.name}</Text>
                                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>{formatInr(Number(it.costPricePaise || 0))}</Text>
                                </TouchableOpacity>
                              ))}
                          </ScrollView>
                        </View>
                      )}

                      <View style={styles.twoCol}>
                        <TextInput
                          style={[styles.input42, styles.colField, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                          placeholder={t('Product Name', 'प्रोडक्ट नाम')}
                          placeholderTextColor={palette.muted}
                          value={ln.productName}
                          onChangeText={(txt) => setLines((prev) => prev.map((x) => (x.id === ln.id ? { ...x, productName: txt } : x)))}
                        />
                        <TextInput
                          style={[styles.input42, styles.colField, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                          placeholder={t('Brand', 'ब्रांड')}
                          placeholderTextColor={palette.muted}
                          value={ln.brand}
                          onChangeText={(txt) => setLines((prev) => prev.map((x) => (x.id === ln.id ? { ...x, brand: txt } : x)))}
                        />
                      </View>

                      <View style={styles.filterPillsWrap}>
                        {UNIT_LIST.map((u) => (
                          <TouchableOpacity
                            key={u}
                            style={[styles.chip, { backgroundColor: ln.unit === u ? palette.blue : palette.cardSub, borderColor: ln.unit === u ? palette.blue : palette.border }]}
                            onPress={() => setLines((prev) => prev.map((x) => (x.id === ln.id ? { ...x, unit: u } : x)))}
                          >
                            <Text style={{ color: ln.unit === u ? '#FFFFFF' : palette.text, fontSize: 11.5, fontWeight: '600' }}>{u}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <View style={styles.fourCol}>
                        <View style={styles.colField}>
                          <Text style={[styles.lbl, { color: palette.muted }]}>{t('Ordered', 'ऑर्डर')}</Text>
                          <TextInput
                            style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                            keyboardType="numeric"
                            value={String(ln.orderedQty)}
                            onChangeText={(txt) => {
                              const ord = Math.max(0, Number(txt || 0));
                              setLines((prev) => prev.map((x) => (x.id === ln.id ? { ...x, orderedQty: ord, receivedQty: Math.min(x.receivedQty, ord) } : x)));
                            }}
                          />
                        </View>
                        <View style={styles.colField}>
                          <Text style={[styles.lbl, { color: palette.muted }]}>{t('Received', 'प्राप्त')}</Text>
                          <TextInput
                            style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                            keyboardType="numeric"
                            value={String(ln.receivedQty)}
                            onChangeText={(txt) => setLines((prev) => prev.map((x) => (x.id === ln.id ? { ...x, receivedQty: Math.max(0, Number(txt || 0)) } : x)))}
                          />
                        </View>
                        <View style={styles.colField}>
                          <Text style={[styles.lbl, { color: palette.muted }]}>{t('Rate ₹', 'रेट ₹')}</Text>
                          <TextInput
                            style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                            keyboardType="numeric"
                            value={String(ln.purchaseRatePaise / 100)}
                            onChangeText={(txt) => setLines((prev) => prev.map((x) => (x.id === ln.id ? { ...x, purchaseRatePaise: Math.round(Math.max(0, Number(txt || 0)) * 100) } : x)))}
                          />
                        </View>
                        <View style={styles.colField}>
                          <Text style={[styles.lbl, { color: palette.muted }]}>GST %</Text>
                          <TextInput
                            style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                            keyboardType="numeric"
                            value={String(ln.gstPct)}
                            onChangeText={(txt) => setLines((prev) => prev.map((x) => (x.id === ln.id ? { ...x, gstPct: Math.max(0, Number(txt || 0)) } : x)))}
                          />
                        </View>
                      </View>

                      <Text style={{ color: palette.blue, fontSize: 13, fontWeight: '700', textAlign: 'right' }}>
                        {t('Total:', 'योग:')} {formatInr(lt.lineTotal)}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {/* 3 & 4. Totals & Payment */}
              <View style={[styles.secBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                <Text style={[styles.secTitle, { color: palette.text }]}>{t('3. Totals & Payment', '3. कुल व भुगतान')}</Text>
                <View style={styles.threeCol}>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>{t('Transport ₹', 'भाड़ा ₹')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      keyboardType="numeric"
                      value={transportRsInput}
                      onChangeText={setTransportRsInput}
                    />
                  </View>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>{t('Extra ₹', 'अन्य ₹')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      keyboardType="numeric"
                      value={extraExpenseRsInput}
                      onChangeText={setExtraExpenseRsInput}
                    />
                  </View>
                  <View style={styles.colField}>
                    <Text style={[styles.lbl, { color: palette.text }]}>{t('Paid ₹', 'जमा ₹')}</Text>
                    <TextInput
                      style={[styles.input42, { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                      keyboardType="numeric"
                      value={initialPaidRsInput}
                      onChangeText={setInitialPaidRsInput}
                    />
                  </View>
                </View>

                <View style={styles.filterPillsWrap}>
                  {PAYMENT_MODES.map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.chip, { backgroundColor: payModeInput === m ? palette.blue : palette.card, borderColor: payModeInput === m ? palette.blue : palette.border }]}
                      onPress={() => setPayModeInput(m)}
                    >
                      <Text style={{ color: payModeInput === m ? '#FFFFFF' : palette.text, fontSize: 11.5, fontWeight: '600' }}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                  <TextInput
                    style={[styles.input42, { flex: 1, minWidth: 150, backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                    placeholder={t('Ref / Note', 'रेफरेंस')}
                    placeholderTextColor={palette.muted}
                    value={payRefInput}
                    onChangeText={setPayRefInput}
                  />
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {t('Grand Total:', 'कुल:')} {formatInr(liveFormFinancials.grandTotalPaise)}
                  </Text>
                  <Text style={{ color: palette.red, fontSize: 13.5, fontWeight: '700' }}>
                    {t('Due:', 'बाकी:')}{' '}
                    {formatInr(
                      Math.max(
                        0,
                        liveFormFinancials.grandTotalPaise -
                          Math.round(Math.max(0, Number(initialPaidRsInput || 0)) * 100)
                      )
                    )}
                  </Text>
                </View>
              </View>

              {!!formError && (
                <Text style={{ color: palette.red, fontSize: 12.5, fontWeight: '600' }}>{formError}</Text>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: palette.cardSub, borderColor: palette.border }]} onPress={() => setFormOpen(false)}>
                <Text style={{ color: palette.text, fontSize: 13, fontWeight: '600' }}>{t('Cancel', 'रद्द करें')}</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={isSaving} style={[styles.primaryBtn, { backgroundColor: palette.blue }]} onPress={handleSavePurchase}>
                <Check size={15} color="#FFFFFF" />
                <Text style={styles.primaryBtnLabel}>{t('Save', 'सेव करें')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* PURCHASE DETAILS & STOCK RECEIVING MODAL */}
      <Modal visible={Boolean(detailPurchase)} transparent animationType="fade" onRequestClose={() => setDetailPurchaseId(null)}>
        <View style={styles.backdrop}>
          {detailPurchase && (
            <View style={[styles.formModal, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[styles.sectionHeading, { color: palette.text }]}>
                    {detailPurchase.purchaseId} • {detailPurchase.supplierName}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {detailPurchase.invoiceNumber} • {detailPurchase.purchaseDate}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setDetailPurchaseId(null)}>
                  <X size={18} color={palette.muted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 10 }}>
                {detailPurchase.items.map((ln) => {
                  const pending = Math.max(0, ln.orderedQty - ln.receivedQty);
                  return (
                    <View key={ln.id} style={[styles.lineCard, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.semiTxt, { color: palette.text }]}>{ln.productName}</Text>
                        <Text style={{ color: palette.blue, fontSize: 13, fontWeight: '700' }}>{formatInr(computeLineTotals(ln).lineTotal)}</Text>
                      </View>
                      <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                        {t('Ordered:', 'ऑर्डर:')} {ln.orderedQty} • {t('Received:', 'प्राप्त:')} {ln.receivedQty} • {t('Pending:', 'बाकी:')} {pending} {ln.unit}
                      </Text>
                      {pending > 0 && (
                        <View style={styles.inlineGap8}>
                          <TextInput
                            style={[styles.input42, { width: 100, backgroundColor: palette.card, borderColor: palette.border, color: palette.text }]}
                            keyboardType="numeric"
                            value={receiveDraftQty[ln.id] ?? String(pending)}
                            onChangeText={(txt) => setReceiveDraftQty((prev) => ({ ...prev, [ln.id]: txt }))}
                          />
                          <TouchableOpacity style={[styles.chip, { backgroundColor: palette.green, borderColor: palette.green }]} onPress={handleReceivePendingStock}>
                            <Truck size={13} color="#FFFFFF" />
                            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>{t('Receive Stock', 'स्टॉक रिसीव करें')}</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: palette.cardSub, borderColor: palette.border }]} onPress={() => setDetailPurchaseId(null)}>
                  <Text style={{ color: palette.text, fontSize: 12.5, fontWeight: '600' }}>{t('Close', 'बंद करें')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                  onPress={() => {
                    const rec = detailPurchase;
                    setDetailPurchaseId(null);
                    openEditPurchaseModal(rec);
                  }}
                >
                  <Text style={styles.primaryBtnLabel}>{t('Edit', 'बदलें')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* RECORD PAYMENT MODAL */}
      <Modal visible={Boolean(addPayModalPurchaseId)} transparent animationType="fade" onRequestClose={() => setAddPayModalPurchaseId(null)}>
        <View style={styles.backdrop}>
          <View style={[styles.smallModal, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionHeading, { color: palette.text }]}>{t('Record Payment', 'भुगतान दर्ज करें')}</Text>
              <TouchableOpacity onPress={() => setAddPayModalPurchaseId(null)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <View style={styles.colField}>
              <Text style={[styles.lbl, { color: palette.text }]}>{t('Amount ₹ *', 'राशि ₹ *')}</Text>
              <TextInput
                style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                keyboardType="numeric"
                value={addPayAmountRs}
                onChangeText={setAddPayAmountRs}
              />
            </View>

            <View style={styles.filterPillsWrap}>
              {PAYMENT_MODES.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.chip, { backgroundColor: addPayMode === m ? palette.blue : palette.cardSub, borderColor: addPayMode === m ? palette.blue : palette.border }]}
                  onPress={() => setAddPayMode(m)}
                >
                  <Text style={{ color: addPayMode === m ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '600' }}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
              placeholder={t('Reference', 'रेफरेंस')}
              placeholderTextColor={palette.muted}
              value={addPayRef}
              onChangeText={setAddPayRef}
            />

            {!!addPayError && <Text style={{ color: palette.red, fontSize: 12, fontWeight: '600' }}>{addPayError}</Text>}

            <View style={styles.modalFooter}>
              <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: palette.cardSub, borderColor: palette.border }]} onPress={() => setAddPayModalPurchaseId(null)}>
                <Text style={{ color: palette.text, fontSize: 12.5, fontWeight: '600' }}>{t('Cancel', 'रद्द करें')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: palette.blue }]} onPress={handleRecordPayment}>
                <Text style={styles.primaryBtnLabel}>{t('Save', 'सेव करें')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SUPPLIER MODAL */}
      <Modal visible={supModalOpen} transparent animationType="fade" onRequestClose={() => setSupModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.smallModal, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionHeading, { color: palette.text }]}>
                {editingSupId ? t('Edit Supplier', 'सप्लायर बदलें') : t('Add Supplier', 'सप्लायर जोड़ें')}
              </Text>
              <TouchableOpacity onPress={() => setSupModalOpen(false)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
              placeholder={t('Supplier Name *', 'सप्लायर नाम *')}
              placeholderTextColor={palette.muted}
              value={supNameField}
              onChangeText={setSupNameField}
            />
            <TextInput
              style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
              placeholder={t('Company Name', 'कंपनी नाम')}
              placeholderTextColor={palette.muted}
              value={supCompanyField}
              onChangeText={setSupCompanyField}
            />
            <TextInput
              style={[styles.input42, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
              placeholder={t('Phone', 'फ़ोन')}
              placeholderTextColor={palette.muted}
              keyboardType="phone-pad"
              value={supPhoneField}
              onChangeText={(txt) => setSupPhoneField(normalizePhone(txt))}
            />

            {!!supError && <Text style={{ color: palette.red, fontSize: 12, fontWeight: '600' }}>{supError}</Text>}

            <View style={styles.modalFooter}>
              <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: palette.cardSub, borderColor: palette.border }]} onPress={() => setSupModalOpen(false)}>
                <Text style={{ color: palette.text, fontSize: 12.5, fontWeight: '600' }}>{t('Cancel', 'रद्द करें')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: palette.blue }]} onPress={handleSaveSupplier}>
                <Text style={styles.primaryBtnLabel}>{t('Save', 'सेव करें')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  rootStack: { gap: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  inlineGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeading: { fontSize: 17, fontWeight: '700' },
  semiTxt: { fontSize: 13.5, fontWeight: '700' },
  tdTxt: { fontSize: 13, fontWeight: '500' },
  mutedTxt: { fontSize: 12.5, fontWeight: '500' },

  noticeBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 11, borderWidth: 1 },
  topBarRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  tabsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  navTabBtn: { height: 38, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { height: 40, paddingHorizontal: 15, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  secondaryBtn: { height: 38, paddingHorizontal: 13, borderRadius: 10, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  primaryBtnLabel: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },

  fourCardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kpiCard: { flex: 1, minWidth: 205, padding: 16, borderRadius: 15, borderWidth: 1, gap: 6 },
  kpiTitle: { fontSize: 12.5, fontWeight: '500' },
  kpiVal: { fontSize: 22, fontWeight: '700' },
  kpiSub: { fontSize: 12, fontWeight: '500' },
  iconBox: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },

  filterCard: { padding: 15, borderRadius: 15, borderWidth: 1, gap: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  searchBox: { flex: 1, minWidth: 240, height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 13, height: '100%' },
  resetChip: { height: 36, paddingHorizontal: 11, borderRadius: 9, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  filterPillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { height: 33, paddingHorizontal: 11, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },

  tableCard: { borderRadius: 15, borderWidth: 1, overflow: 'hidden' },
  tableHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, gap: 8 },
  thLbl: { fontSize: 11.5, fontWeight: '700' },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, gap: 8 },
  statusTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7, borderWidth: 1, alignSelf: 'flex-start' },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 6 },
  miniIconBtn: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  paginationRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 },

  supCard: { padding: 15, borderRadius: 14, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  supStatsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'center' },

  emptyCard: { paddingVertical: 40, paddingHorizontal: 20, borderRadius: 15, borderWidth: 1, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },

  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.52)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  formModal: { width: '100%', maxWidth: 760, padding: 20, borderRadius: 16, borderWidth: 1, gap: 14 },
  smallModal: { width: '100%', maxWidth: 430, padding: 20, borderRadius: 16, borderWidth: 1, gap: 12 },
  secBox: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 10 },
  secTitle: { fontSize: 14.5, fontWeight: '700' },
  lineCard: { padding: 12, borderRadius: 11, borderWidth: 1, gap: 10 },
  pickerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7 },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  threeCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  fourCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colField: { flex: 1, minWidth: 140, gap: 5 },
  lbl: { fontSize: 12, fontWeight: '600' },
  input42: { height: 42, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, paddingTop: 4 },
});