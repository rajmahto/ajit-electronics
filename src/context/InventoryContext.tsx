import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { STORE_PRODUCTS } from '../config/products.data';
import { getAutoProductPhoto, ProductCategoryKey } from '../utils/catalogImages';

export type TxType = 'purchase' | 'sale' | 'expense' | 'payment_out';
export type SummaryPeriod = 'today' | 'weekly' | 'monthly' | 'yearly' | 'all';
export type PaymentMode = 'UPI' | 'Cash';

export interface InventoryItem {
  id: string;
  name: string;
  brand: string;
  imageUri: string;
  category: ProductCategoryKey;
  customCategory?: string;
  quality: string;
  unit: string;
  costPricePaise: number;
  sellPricePaise: number;
  stockIn: number;
  soldQty: number;
  currentStock: number;
  broughtDateLabel: string;
  warrantyMonths: number;
}

export interface BillingRecord {
  id: string;
  billNo: string;
  productId: string;
  productName: string;
  brand: string;
  imageUri: string;
  category: ProductCategoryKey;
  quality: string;
  paymentMode: PaymentMode;
  customerName: string;
  customerPhone: string;
  qty: number;
  sellRatePaise: number;
  costRatePaise: number;
  totalPaise: number;
  profitLossPaise: number;
  purchasedAtMs: number;
  purchasedDateLabel: string;
  warrantyMonths: number;
  warrantyExpiresAtMs: number;
  warrantyExpiryLabel: string;
}

export interface StockTransaction {
  id: string;
  productId: string;
  productName: string;
  type: TxType;
  qty: number;
  ratePaise: number;
  totalPaise: number;
  paymentMode?: PaymentMode;
  note?: string;
  timestamp: number;
  dateLabel: string;
}

interface PersistedInventoryState {
  items: InventoryItem[];
  bills: BillingRecord[];
  transactions: StockTransaction[];
  categories: string[];
}

interface InventoryContextType {
  items: InventoryItem[];
  sortedByTopSold: InventoryItem[];
  bills: BillingRecord[];
  transactions: StockTransaction[];
  categories: string[];
  addCategory: (name: string) => boolean;
  removeCategory: (name: string) => void;
  recordPurchase: (
    productId: string,
    qty: number,
    purchaseRateRupees: number,
    paymentMode?: PaymentMode,
    note?: string
  ) => void;
  recordExpense: (
    title: string,
    amountRupees: number,
    paymentMode: PaymentMode,
    note?: string
  ) => boolean;
  recordPaymentOut: (
    partyName: string,
    amountRupees: number,
    paymentMode: PaymentMode,
    note?: string
  ) => boolean;
  recordSaleAndBill: (data: {
    productId: string;
    qty: number;
    sellRateRupees: number;
    paymentMode: PaymentMode;
    billDateInput?: string;
    customerName?: string;
    customerPhone?: string;
    warrantyMonths?: number;
  }) => { ok: boolean; bill?: BillingRecord; message?: string };
  addNewProduct: (data: {
    name: string;
    brand?: string;
    imageUri: string;
    category: ProductCategoryKey;
    customCategory?: string;
    quality: string;
    unit: string;
    costRupees: number;
    sellRupees: number;
    openingStock: number;
    warrantyMonths: number;
  }) => void;
  getSalesSummary: (period: SummaryPeriod) => {
    totalSalesPaise: number;
    totalPurchasePaise: number;
    totalExpensePaise: number;
    totalPaymentOutPaise: number;
    netProfitLossPaise: number;
    totalSoldUnits: number;
    billCount: number;
  };
  getProductSalesBreakdown: (period: SummaryPeriod) => {
    productId: string;
    productName: string;
    brand: string;
    imageUri: string;
    soldQty: number;
    earnedPaise: number;
    profitPaise: number;
    currentStock: number;
  }[];
  isWarrantyExpired: (bill: BillingRecord) => boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'ajit_enterprises_inventory_state_v2';
const DEFAULT_CATEGORIES = ['Wiring', 'Lighting', 'Appliances', 'Other'];

const loadOptionalModule = async (moduleName: string): Promise<any | null> => {
  try {
    const dynamicImport = new Function('m', 'return import(m)');
    return await dynamicImport(moduleName);
  } catch {
    return null;
  }
};

const readStorageString = async (key: string): Promise<string | null> => {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      return null;
    }
    return null;
  }

  const AsyncStorageMod = await loadOptionalModule('@react-native-async-storage/async-storage');
  const storage = AsyncStorageMod?.default || AsyncStorageMod;
  if (storage && typeof storage.getItem === 'function') {
    return await storage.getItem(key);
  }
  return null;
};

const writeStorageString = async (key: string, value: string): Promise<void> => {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage quota/private mode errors
    }
    return;
  }

  const AsyncStorageMod = await loadOptionalModule('@react-native-async-storage/async-storage');
  const storage = AsyncStorageMod?.default || AsyncStorageMod;
  if (storage && typeof storage.setItem === 'function') {
    await storage.setItem(key, value);
  }
};

const normalizeCategory = (cat: unknown, name = ''): ProductCategoryKey => {
  if (
    cat === 'wiring' ||
    cat === 'lighting' ||
    cat === 'appliances' ||
    cat === 'other'
  ) {
    return cat;
  }
  const lower = `${String(cat || '')} ${name}`.toLowerCase();
  if (lower.includes('wire') || lower.includes('switch') || lower.includes('socket') || lower.includes('mcb')) {
    return 'wiring';
  }
  if (lower.includes('led') || lower.includes('light') || lower.includes('lamp')) {
    return 'lighting';
  }
  if (lower.includes('fan') || lower.includes('iron') || lower.includes('kettle') || lower.includes('heater') || lower.includes('geyser')) {
    return 'appliances';
  }
  return 'other';
};

const ensureValidPhotoUri = (
  uri: string | undefined,
  name: string,
  category: ProductCategoryKey
): string => {
  if (typeof uri === 'string' && uri.trim().length > 0) {
    return uri.trim();
  }
  return getAutoProductPhoto(name, category);
};

const getProductImage = (p: unknown, name: string, category: ProductCategoryKey): string => {
  if (!p || typeof p !== 'object') return getAutoProductPhoto(name, category);
  const rec = p as Record<string, unknown>;
  if (typeof rec.image === 'string' && rec.image.trim()) return rec.image.trim();
  if (typeof rec.imageUri === 'string' && rec.imageUri.trim()) return rec.imageUri.trim();
  return getAutoProductPhoto(name, category);
};

const getProductBrand = (p: unknown): string => {
  if (!p || typeof p !== 'object') return 'Generic';
  const rec = p as Record<string, unknown>;
  return typeof rec.brand === 'string' && rec.brand.trim()
    ? rec.brand.trim()
    : 'Generic';
};

const parseWarrantyMonths = (wText: string): number => {
  const lower = wText.toLowerCase();
  if (lower.includes('36')) return 36;
  if (lower.includes('2 year') || lower.includes('2 years')) return 24;
  if (lower.includes('1 year')) return 12;
  if (lower.includes('6 month')) return 6;
  return 0;
};

const addMonthsToDate = (baseMs: number, months: number): number => {
  if (!months || months <= 0) return baseMs;
  const d = new Date(baseMs);
  d.setMonth(d.getMonth() + months);
  return d.getTime();
};

const formatDateIN = (ms: number): string =>
  new Date(ms).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const parseInputDateMs = (dateStr?: string): number => {
  if (!dateStr || !dateStr.trim()) return Date.now();
  const parsed = Date.parse(dateStr.trim());
  return Number.isNaN(parsed) ? Date.now() : parsed;
};

const initialItems: InventoryItem[] = STORE_PRODUCTS.map((p, idx) => {
  const cat = normalizeCategory(p.category, p.name);
  const costPaise = Math.round(p.pricePaise * 0.76);
  const opening = 8 + (idx % 14);
  const sold = (idx * 3) % 11;
  const broughtMs = Date.now() - ((idx % 9) + 2) * DAY_MS;

  return {
    id: p.id,
    name: p.name,
    brand: getProductBrand(p),
    imageUri: getProductImage(p, p.name, cat),
    category: cat,
    customCategory:
      cat === 'wiring'
        ? 'Wiring'
        : cat === 'lighting'
        ? 'Lighting'
        : cat === 'appliances'
        ? 'Appliances'
        : 'Other',
    quality: idx % 2 === 0 ? 'ISI / Heavy Grade' : 'Standard Pro',
    unit: p.unit,
    costPricePaise: costPaise,
    sellPricePaise: p.pricePaise,
    stockIn: opening + sold,
    soldQty: sold,
    currentStock: opening,
    broughtDateLabel: formatDateIN(broughtMs),
    warrantyMonths: parseWarrantyMonths(p.warranty),
  };
});

const seedBills: BillingRecord[] = (() => {
  const now = Date.now();
  const b1Bought = now - 3 * DAY_MS;
  const b1Exp = addMonthsToDate(b1Bought, 12);
  const b2Bought = now - 390 * DAY_MS;
  const b2Exp = addMonthsToDate(b2Bought, 6);

  return [
    {
      id: 'bill-seed-1',
      billNo: 'BILL-1001',
      productId: 'p23',
      productName: 'Ceiling Fan (1200mm High Speed)',
      brand: 'Havells',
      imageUri: getAutoProductPhoto('Ceiling Fan (1200mm High Speed)', 'appliances'),
      category: 'appliances',
      quality: 'ISI / Heavy Grade',
      paymentMode: 'UPI',
      customerName: 'Amit Kumar',
      customerPhone: '+91 9835011223',
      qty: 1,
      sellRatePaise: 185000,
      costRatePaise: 140600,
      totalPaise: 185000,
      profitLossPaise: 44400,
      purchasedAtMs: b1Bought,
      purchasedDateLabel: formatDateIN(b1Bought),
      warrantyMonths: 12,
      warrantyExpiresAtMs: b1Exp,
      warrantyExpiryLabel: formatDateIN(b1Exp),
    },
    {
      id: 'bill-seed-2',
      billNo: 'BILL-1002',
      productId: 'p13',
      productName: 'LED Tube Light 20W/24W',
      brand: 'Syska',
      imageUri: getAutoProductPhoto('LED Tube Light 20W/24W', 'lighting'),
      category: 'lighting',
      quality: 'Standard Pro',
      paymentMode: 'Cash',
      customerName: 'Deepak Sharma',
      customerPhone: '+91 9431122334',
      qty: 2,
      sellRatePaise: 24000,
      costRatePaise: 18240,
      totalPaise: 48000,
      profitLossPaise: 11520,
      purchasedAtMs: b2Bought,
      purchasedDateLabel: formatDateIN(b2Bought),
      warrantyMonths: 6,
      warrantyExpiresAtMs: b2Exp,
      warrantyExpiryLabel: formatDateIN(b2Exp),
    },
  ];
})();

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<InventoryItem[]>(initialItems);
  const [bills, setBills] = useState<BillingRecord[]>(seedBills);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const raw = await readStorageString(STORAGE_KEY);
      if (!active) return;

      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<PersistedInventoryState>;
          if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
            setCategories(parsed.categories);
          }
          if (Array.isArray(parsed.items) && parsed.items.length > 0) {
            setItems(
              parsed.items.map((it) => {
                const cat = normalizeCategory(it.category, it.name);
                return {
                  ...it,
                  category: cat,
                  imageUri: ensureValidPhotoUri(it.imageUri, it.name, cat),
                };
              })
            );
          }
          if (Array.isArray(parsed.bills)) {
            setBills(
              parsed.bills.map((b) => {
                const cat = normalizeCategory(b.category, b.productName);
                return {
                  ...b,
                  category: cat,
                  imageUri: ensureValidPhotoUri(b.imageUri, b.productName, cat),
                };
              })
            );
          }
          if (Array.isArray(parsed.transactions)) {
            setTransactions(parsed.transactions);
          }
        } catch {
          // Keep defaults
        }
      }

      setHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedInventoryState = {
      items,
      bills,
      transactions,
      categories,
    };
    void writeStorageString(STORAGE_KEY, JSON.stringify(payload));
  }, [hydrated, items, bills, transactions, categories]);

  const addCategory = (name: string): boolean => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    const exists = categories.some((c) => c.toLowerCase() === trimmed.toLowerCase());
    if (exists) return true;
    setCategories((prev) => [...prev, trimmed]);
    return true;
  };

  const removeCategory = (name: string) => {
    if (DEFAULT_CATEGORIES.includes(name)) return;
    setCategories((prev) => prev.filter((c) => c !== name));
  };

  const sortedByTopSold = useMemo(() => {
    return [...items].sort((a, b) => b.soldQty - a.soldQty);
  }, [items]);

  const isWarrantyExpired = (bill: BillingRecord): boolean => {
    if (!bill.warrantyMonths || bill.warrantyMonths <= 0) return false;
    return Date.now() > bill.warrantyExpiresAtMs;
  };

  const isTimestampInPeriod = (ts: number, period: SummaryPeriod): boolean => {
    const now = Date.now();
    const nowDate = new Date(now);
    const startOfToday = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate()
    ).getTime();
    const sevenDaysAgo = now - 7 * DAY_MS;

    if (period === 'today') return ts >= startOfToday;
    if (period === 'weekly') return ts >= sevenDaysAgo;
    if (period === 'monthly') {
      const d = new Date(ts);
      return (
        d.getMonth() === nowDate.getMonth() &&
        d.getFullYear() === nowDate.getFullYear()
      );
    }
    if (period === 'yearly') {
      return new Date(ts).getFullYear() === nowDate.getFullYear();
    }
    return true;
  };

  const recordPurchase = (
    productId: string,
    qty: number,
    purchaseRateRupees: number,
    paymentMode: PaymentMode = 'Cash',
    note = ''
  ) => {
    if (qty <= 0 || purchaseRateRupees <= 0) return;
    const ratePaise = Math.round(purchaseRateRupees * 100);
    const now = Date.now();

    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== productId) return item;
        const oldStock = Math.max(0, item.currentStock);
        const totalCost = oldStock * item.costPricePaise + qty * ratePaise;
        const nextStock = oldStock + qty;
        const nextAvgCost = nextStock > 0 ? Math.round(totalCost / nextStock) : ratePaise;

        setTransactions((txPrev) => [
          {
            id: `tx-${now}-${Math.random().toString(36).slice(2, 6)}`,
            productId: item.id,
            productName: item.name,
            type: 'purchase',
            qty,
            ratePaise,
            totalPaise: qty * ratePaise,
            paymentMode,
            note: note.trim(),
            timestamp: now,
            dateLabel: formatDateIN(now),
          },
          ...txPrev,
        ]);

        return {
          ...item,
          costPricePaise: nextAvgCost,
          stockIn: item.stockIn + qty,
          currentStock: nextStock,
          broughtDateLabel: formatDateIN(now),
        };
      })
    );
  };

  const recordExpense = (
    title: string,
    amountRupees: number,
    paymentMode: PaymentMode,
    note = ''
  ): boolean => {
    if (!title.trim() || !Number.isFinite(amountRupees) || amountRupees <= 0) {
      return false;
    }
    const now = Date.now();
    const totalPaise = Math.round(amountRupees * 100);

    setTransactions((prev) => [
      {
        id: `tx-exp-${now}-${Math.random().toString(36).slice(2, 6)}`,
        productId: 'expense',
        productName: title.trim(),
        type: 'expense',
        qty: 1,
        ratePaise: totalPaise,
        totalPaise,
        paymentMode,
        note: note.trim(),
        timestamp: now,
        dateLabel: formatDateIN(now),
      },
      ...prev,
    ]);
    return true;
  };

  const recordPaymentOut = (
    partyName: string,
    amountRupees: number,
    paymentMode: PaymentMode,
    note = ''
  ): boolean => {
    if (!partyName.trim() || !Number.isFinite(amountRupees) || amountRupees <= 0) {
      return false;
    }
    const now = Date.now();
    const totalPaise = Math.round(amountRupees * 100);

    setTransactions((prev) => [
      {
        id: `tx-pay-${now}-${Math.random().toString(36).slice(2, 6)}`,
        productId: 'payment_out',
        productName: partyName.trim(),
        type: 'payment_out',
        qty: 1,
        ratePaise: totalPaise,
        totalPaise,
        paymentMode,
        note: note.trim(),
        timestamp: now,
        dateLabel: formatDateIN(now),
      },
      ...prev,
    ]);
    return true;
  };

  const recordSaleAndBill = (data: {
    productId: string;
    qty: number;
    sellRateRupees: number;
    paymentMode: PaymentMode;
    billDateInput?: string;
    customerName?: string;
    customerPhone?: string;
    warrantyMonths?: number;
  }): { ok: boolean; bill?: BillingRecord; message?: string } => {
    const target = items.find((i) => i.id === data.productId);
    if (!target) return { ok: false, message: 'Product not found' };
    if (data.qty <= 0 || data.sellRateRupees <= 0) {
      return { ok: false, message: 'Enter valid quantity and price' };
    }
    if (target.currentStock < data.qty) {
      return { ok: false, message: 'Insufficient stock available' };
    }

    const billMs = parseInputDateMs(data.billDateInput);
    const sellRatePaise = Math.round(data.sellRateRupees * 100);
    const totalPaise = sellRatePaise * data.qty;
    const profitLossPaise = (sellRatePaise - target.costPricePaise) * data.qty;
    const wMonths =
      typeof data.warrantyMonths === 'number' ? data.warrantyMonths : target.warrantyMonths;
    const expMs = addMonthsToDate(billMs, wMonths);

    const newBill: BillingRecord = {
      id: `bill-${Date.now()}`,
      billNo: `BILL-${Math.floor(1050 + Math.random() * 8900)}`,
      productId: target.id,
      productName: target.name,
      brand: target.brand,
      imageUri: ensureValidPhotoUri(target.imageUri, target.name, target.category),
      category: target.category,
      quality: target.quality,
      paymentMode: data.paymentMode,
      customerName: data.customerName?.trim() || 'Walk-in Customer',
      customerPhone: data.customerPhone?.trim() || '',
      qty: data.qty,
      sellRatePaise,
      costRatePaise: target.costPricePaise,
      totalPaise,
      profitLossPaise,
      purchasedAtMs: billMs,
      purchasedDateLabel: formatDateIN(billMs),
      warrantyMonths: wMonths,
      warrantyExpiresAtMs: expMs,
      warrantyExpiryLabel: wMonths > 0 ? formatDateIN(expMs) : 'No Warranty',
    };

    setItems((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              soldQty: item.soldQty + data.qty,
              currentStock: item.currentStock - data.qty,
            }
          : item
      )
    );

    setBills((prev) => [newBill, ...prev]);
    setTransactions((prev) => [
      {
        id: `tx-sale-${Date.now()}`,
        productId: target.id,
        productName: target.name,
        type: 'sale',
        qty: data.qty,
        ratePaise: sellRatePaise,
        totalPaise,
        paymentMode: data.paymentMode,
        timestamp: billMs,
        dateLabel: formatDateIN(billMs),
      },
      ...prev,
    ]);

    return { ok: true, bill: newBill };
  };

  const addNewProduct = (data: {
    name: string;
    brand?: string;
    imageUri: string;
    category: ProductCategoryKey;
    customCategory?: string;
    quality: string;
    unit: string;
    costRupees: number;
    sellRupees: number;
    openingStock: number;
    warrantyMonths: number;
  }) => {
    const now = Date.now();
    const costPricePaise = Math.round(data.costRupees * 100);
    const sellPricePaise = Math.round(data.sellRupees * 100);
    const opening = Math.max(0, Math.floor(data.openingStock));
    const id = `prod-${now}`;

    const created: InventoryItem = {
      id,
      name: data.name.trim(),
      brand: data.brand?.trim() || 'Generic',
      imageUri: ensureValidPhotoUri(data.imageUri, data.name, data.category),
      category: data.category,
      customCategory: data.customCategory?.trim() || undefined,
      quality: data.quality.trim() || 'Standard Grade',
      unit: data.unit.trim() || 'Piece',
      costPricePaise,
      sellPricePaise,
      stockIn: opening,
      soldQty: 0,
      currentStock: opening,
      broughtDateLabel: formatDateIN(now),
      warrantyMonths: Math.max(0, Math.floor(data.warrantyMonths)),
    };

    setItems((prev) => [created, ...prev]);

    if (opening > 0 && costPricePaise > 0) {
      setTransactions((prev) => [
        {
          id: `tx-open-${now}`,
          productId: id,
          productName: created.name,
          type: 'purchase',
          qty: opening,
          ratePaise: costPricePaise,
          totalPaise: opening * costPricePaise,
          timestamp: now,
          dateLabel: formatDateIN(now),
        },
        ...prev,
      ]);
    }
  };

  const getSalesSummary = (period: SummaryPeriod) => {
    const periodBills = bills.filter((b) => isTimestampInPeriod(b.purchasedAtMs, period));
    const periodPurchases = transactions.filter(
      (tx) => tx.type === 'purchase' && isTimestampInPeriod(tx.timestamp, period)
    );
    const periodExpenses = transactions.filter(
      (tx) => tx.type === 'expense' && isTimestampInPeriod(tx.timestamp, period)
    );
    const periodPaymentsOut = transactions.filter(
      (tx) => tx.type === 'payment_out' && isTimestampInPeriod(tx.timestamp, period)
    );

    const totalSalesPaise = periodBills.reduce((acc, b) => acc + b.totalPaise, 0);
    const totalSoldUnits = periodBills.reduce((acc, b) => acc + b.qty, 0);
    const grossProfitPaise = periodBills.reduce((acc, b) => acc + b.profitLossPaise, 0);
    const totalPurchasePaise = periodPurchases.reduce((acc, tx) => acc + tx.totalPaise, 0);
    const totalExpensePaise = periodExpenses.reduce((acc, tx) => acc + tx.totalPaise, 0);
    const totalPaymentOutPaise = periodPaymentsOut.reduce((acc, tx) => acc + tx.totalPaise, 0);

    return {
      totalSalesPaise,
      totalPurchasePaise,
      totalExpensePaise,
      totalPaymentOutPaise,
      netProfitLossPaise: grossProfitPaise - totalExpensePaise,
      totalSoldUnits,
      billCount: periodBills.length,
    };
  };

  const getProductSalesBreakdown = (period: SummaryPeriod) => {
    const periodBills = bills.filter((b) => isTimestampInPeriod(b.purchasedAtMs, period));

    return items
      .map((it) => {
        const matching = periodBills.filter((b) => b.productId === it.id);
        const soldInPeriod =
          period === 'all'
            ? it.soldQty
            : matching.reduce((s, b) => s + b.qty, 0);
        const earnedInPeriod =
          period === 'all'
            ? soldInPeriod * it.sellPricePaise
            : matching.reduce((s, b) => s + b.totalPaise, 0);
        const profitInPeriod =
          period === 'all'
            ? soldInPeriod * (it.sellPricePaise - it.costPricePaise)
            : matching.reduce((s, b) => s + b.profitLossPaise, 0);

        return {
          productId: it.id,
          productName: it.name,
          brand: it.brand,
          imageUri: ensureValidPhotoUri(it.imageUri, it.name, it.category),
          soldQty: soldInPeriod,
          earnedPaise: earnedInPeriod,
          profitPaise: profitInPeriod,
          currentStock: it.currentStock,
        };
      })
      .sort((a, b) => b.earnedPaise - a.earnedPaise || b.soldQty - a.soldQty);
  };

  return (
    <InventoryContext.Provider
      value={{
        items,
        sortedByTopSold,
        bills,
        transactions,
        categories,
        addCategory,
        removeCategory,
        recordPurchase,
        recordExpense,
        recordPaymentOut,
        recordSaleAndBill,
        addNewProduct,
        getSalesSummary,
        getProductSalesBreakdown,
        isWarrantyExpired,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory must be used within InventoryProvider');
  return ctx;
};