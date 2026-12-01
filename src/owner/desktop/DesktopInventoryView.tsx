import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  Platform,
} from 'react-native';
import {
  Package,
  Boxes,
  AlertTriangle,
  XCircle,
  Plus,
  Search,
  LayoutGrid,
  List,
  RotateCcw,
  Eye,
  Edit3,
  SlidersHorizontal,
  History,
  Archive,
  X,
  Check,
  ImagePlus,
  Trash2,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';
import {
  getAutoProductPhoto,
  ProductCategoryKey,
} from '../../utils/catalogImages';

export interface InventoryPalette {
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

type StockStatusFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'archived';
type SortKey = 'name' | 'price' | 'recent' | 'stock';
type DetailTab =
  | 'overview'
  | 'stock_history'
  | 'purchase_history'
  | 'sales_history'
  | 'warranty_history';

interface StockLedgerEntry {
  id: string;
  productId: string;
  date: string;
  delta: number;
  reason: string;
  reference: string;
}

const SUBCATEGORIES_BY_CAT: Record<ProductCategoryKey, string[]> = {
  wiring: ['FR PVC Wire', 'Modular Switches', 'Sockets & Plates', 'MCB & Distribution'],
  lighting: [
    'LED Bulbs & Battens',
    'Panel & Downlights',
    'Concealed & Spot Lights',
    'Flood & Street Lights',
  ],
  appliances: [
    'Ceiling & Exhaust Fans',
    'Water Heaters & Geysers',
    'Irons & Kitchen Appliances',
    'Coolers & Motors',
  ],
  other: [
    'Switch Boards',
    'Tape, Clamps & Fasteners',
    'Extensions & Holders',
    'General Electrical',
  ],
};

const UNIT_OPTIONS = ['Piece', 'Coil', 'Meter', 'Box', 'Roll', 'Set', 'Pair', 'Packet'];
const ALLOWED_IMG_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

const isAllowedImageUrl = (uri: string): boolean => {
  const clean = String(uri || '').trim().toLowerCase();
  if (!clean) return false;
  if (
    clean.startsWith('data:image/jpeg') ||
    clean.startsWith('data:image/jpg') ||
    clean.startsWith('data:image/png') ||
    clean.startsWith('data:image/webp')
  ) {
    return true;
  }
  if (
    clean.startsWith('blob:') ||
    clean.startsWith('http://') ||
    clean.startsWith('https://') ||
    clean.startsWith('file://')
  ) {
    const noQuery = clean.split('?')[0];
    return (
      ALLOWED_IMG_EXTS.some((ext) => noQuery.endsWith(ext)) ||
      clean.startsWith('blob:') ||
      clean.startsWith('file://')
    );
  }
  return false;
};

const formatInr = (rupees: number): string => {
  const n = Number.isFinite(rupees) ? rupees : 0;
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

const getCategoryDisplayName = (catKey: string, customCat?: string): string => {
  if (customCat && customCat.trim()) return customCat.trim();
  switch (catKey) {
    case 'wiring':
      return 'Wiring & Accessories';
    case 'lighting':
      return 'Lighting Items';
    case 'appliances':
      return 'Electrical Appliances';
    default:
      return 'Other Electrical Items';
  }
};

export const DesktopInventoryView: React.FC<{
  palette: InventoryPalette;
  globalSearch?: string;
}> = ({ palette, globalSearch = '' }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const {
    items,
    bills,
    purchases,
    addNewProduct,
    updateProduct,
    adjustStock,
    restockProduct,
    archiveProduct,
    deleteProduct,
  } = invCtx || {};

  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const safePurchases: any[] = Array.isArray(purchases) ? purchases : [];

  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [page, setPage] = useState<number>(1);
  const pageSize = 8;

  const [localMovements, setLocalMovements] = useState<StockLedgerEntry[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [formError, setFormError] = useState('');

  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategoryKey>('wiring');
  const [prodSubcategory, setProdSubcategory] = useState('');
  const [prodCustomCategory, setProdCustomCategory] = useState('');
  const [prodModelNo, setProdModelNo] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodBarcode, setProdBarcode] = useState('');
  const [prodDescription, setProdDescription] = useState('');

  const [imageUriInput, setImageUriInput] = useState('');
  const [imageError, setImageError] = useState('');
  const [compressImage, setCompressImage] = useState(true);
  const [cropSquare, setCropSquare] = useState(true);

  const [costPriceInput, setCostPriceInput] = useState('');
  const [sellPriceInput, setSellPriceInput] = useState('');
  const [mrpInput, setMrpInput] = useState('');
  const [gstRateInput, setGstRateInput] = useState('18');
  const [discountInput, setDiscountInput] = useState('0');

  const [openingStockInput, setOpeningStockInput] = useState('10');
  const [unitInput, setUnitInput] = useState('Piece');
  const [minStockInput, setMinStockInput] = useState('5');
  const [rackLocationInput, setRackLocationInput] = useState('');

  const [warrantyAvailable, setWarrantyAvailable] = useState(false);
  const [warrantyMonthsInput, setWarrantyMonthsInput] = useState('0');
  const [warrantyNotesInput, setWarrantyNotesInput] = useState('');

  const [stockModalProduct, setStockModalProduct] = useState<any>(null);
  const [stockDeltaType, setStockDeltaType] = useState<'in' | 'out'>('in');
  const [stockQtyInput, setStockQtyInput] = useState('1');
  const [stockReasonInput, setStockReasonInput] = useState('');
  const [stockError, setStockError] = useState('');

  const [detailProduct, setDetailProduct] = useState<any>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');

  const [archiveTarget, setArchiveTarget] = useState<any>(null);

  const combinedQuery = `${searchText} ${globalSearch}`.trim().toLowerCase();

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    for (const it of safeItems) {
      if (it.brand && String(it.brand).trim()) {
        set.add(String(it.brand).trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [safeItems]);

  const summaryStats = useMemo(() => {
    const activeProducts = safeItems.filter((it) => !it.archived);
    const totalProducts = activeProducts.length;
    const totalStockUnits = activeProducts.reduce(
      (sum, it) => sum + Math.max(0, Number(it.currentStock || 0)),
      0
    );
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const it of activeProducts) {
      const qty = Number(it.currentStock || 0);
      const threshold = Math.max(0, Number(it.minStockAlert ?? 5));
      if (qty <= 0) {
        outOfStockCount += 1;
      } else if (qty <= threshold) {
        lowStockCount += 1;
      }
    }

    return {
      totalProducts,
      totalStockUnits,
      lowStockCount,
      outOfStockCount,
    };
  }, [safeItems]);

  const getProductSku = (it: any): string => {
    if (it.sku && String(it.sku).trim()) return String(it.sku).trim();
    const prefix = String(it.category || 'ELC').slice(0, 3).toUpperCase();
    const suffix = String(it.id || '').slice(-4).toUpperCase() || '0001';
    return `${prefix}-${suffix}`;
  };

  const getProductStockStatus = (
    it: any
  ): {
    key: 'in_stock' | 'low_stock' | 'out_of_stock' | 'archived';
    label: string;
    color: string;
    bg: string;
  } => {
    if (it.archived) {
      return {
        key: 'archived',
        label: t('Archived', 'संग्रहीत'),
        color: palette.muted,
        bg: palette.cardSub,
      };
    }
    const qty = Number(it.currentStock || 0);
    const threshold = Math.max(0, Number(it.minStockAlert ?? 5));
    if (qty <= 0) {
      return {
        key: 'out_of_stock',
        label: t('Out of Stock', 'स्टॉक समाप्त'),
        color: palette.red,
        bg: 'rgba(220, 38, 38, 0.10)',
      };
    }
    if (qty <= threshold) {
      return {
        key: 'low_stock',
        label: t('Low Stock', 'कम स्टॉक'),
        color: palette.orange,
        bg: 'rgba(217, 119, 6, 0.10)',
      };
    }
    return {
      key: 'in_stock',
      label: t('In Stock', 'उपलब्ध'),
      color: palette.green,
      bg: palette.greenTint,
    };
  };

  const filteredProducts = useMemo(() => {
    const list = safeItems.filter((it) => {
      const isArch = Boolean(it.archived);
      if (statusFilter === 'archived') {
        if (!isArch) return false;
      } else {
        if (isArch) return false;
      }

      const st = getProductStockStatus(it);
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'archived' &&
        st.key !== statusFilter
      ) {
        return false;
      }

      if (categoryFilter !== 'all') {
        const catVal = String(it.category || 'other').toLowerCase();
        if (catVal !== categoryFilter.toLowerCase()) return false;
      }

      if (brandFilter !== 'all') {
        if (String(it.brand || '').toLowerCase() !== brandFilter.toLowerCase()) {
          return false;
        }
      }

      if (combinedQuery) {
        const nameMatch = String(it.name || '').toLowerCase().includes(combinedQuery);
        const brandMatch = String(it.brand || '').toLowerCase().includes(combinedQuery);
        const skuMatch = getProductSku(it).toLowerCase().includes(combinedQuery);
        const barcodeMatch = String(it.barcode || '').toLowerCase().includes(combinedQuery);
        const modelMatch = String(it.modelNumber || '').toLowerCase().includes(combinedQuery);
        if (!nameMatch && !brandMatch && !skuMatch && !barcodeMatch && !modelMatch) {
          return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') {
        return String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (sortBy === 'price') {
        return Number(b.sellPricePaise || 0) - Number(a.sellPricePaise || 0);
      }
      if (sortBy === 'stock') {
        return Number(b.currentStock || 0) - Number(a.currentStock || 0);
      }
      const ta = Date.parse(String(a.createdAt || a.updatedAt || '')) || 0;
      const tb = Date.parse(String(b.createdAt || b.updatedAt || '')) || 0;
      return tb - ta;
    });
  }, [safeItems, statusFilter, categoryFilter, brandFilter, combinedQuery, sortBy, palette]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage]);

  const handleResetFilters = () => {
    setSearchText('');
    setCategoryFilter('all');
    setBrandFilter('all');
    setStatusFilter('all');
    setSortBy('recent');
    setPage(1);
  };

  const generateAutoSku = (cat: ProductCategoryKey): string => {
    const prefix =
      cat === 'wiring'
        ? 'WIR'
        : cat === 'lighting'
        ? 'LGT'
        : cat === 'appliances'
        ? 'APP'
        : 'ELC';
    const num = String(safeItems.length + 101).padStart(4, '0');
    return `${prefix}-${num}`;
  };

  const openAddForm = () => {
    setEditingProductId(null);
    setFormError('');
    setImageError('');
    setProdName('');
    setProdBrand('');
    setProdCategory('wiring');
    setProdSubcategory(SUBCATEGORIES_BY_CAT.wiring[0]);
    setProdCustomCategory('');
    setProdModelNo('');
    setProdSku(generateAutoSku('wiring'));
    setProdBarcode('');
    setProdDescription('');
    setImageUriInput('');
    setCompressImage(true);
    setCropSquare(true);
    setCostPriceInput('');
    setSellPriceInput('');
    setMrpInput('');
    setGstRateInput('18');
    setDiscountInput('0');
    setOpeningStockInput('10');
    setUnitInput('Piece');
    setMinStockInput('5');
    setRackLocationInput('');
    setWarrantyAvailable(false);
    setWarrantyMonthsInput('0');
    setWarrantyNotesInput('');
    setFormOpen(true);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOpenAdd = () => openAddForm();
    window.addEventListener('open-add-product-modal', onOpenAdd);
    return () => window.removeEventListener('open-add-product-modal', onOpenAdd);
  });

  const openEditForm = (prod: any) => {
    const catKey: ProductCategoryKey =
      prod.category === 'wiring' ||
      prod.category === 'lighting' ||
      prod.category === 'appliances'
        ? prod.category
        : 'other';

    setEditingProductId(prod.id);
    setFormError('');
    setImageError('');
    setProdName(String(prod.name || ''));
    setProdBrand(String(prod.brand || ''));
    setProdCategory(catKey);
    setProdSubcategory(String(prod.subcategory || SUBCATEGORIES_BY_CAT[catKey][0] || ''));
    setProdCustomCategory(String(prod.customCategory || ''));
    setProdModelNo(String(prod.modelNumber || ''));
    setProdSku(getProductSku(prod));
    setProdBarcode(String(prod.barcode || ''));
    setProdDescription(String(prod.description || ''));
    setImageUriInput(String(prod.imageUri || ''));
    setCostPriceInput(String(Number(prod.costPricePaise || 0) / 100 || ''));
    setSellPriceInput(String(Number(prod.sellPricePaise || 0) / 100 || ''));
    setMrpInput(prod.mrpRupees ? String(prod.mrpRupees) : '');
    setGstRateInput(prod.gstRate !== undefined ? String(prod.gstRate) : '18');
    setDiscountInput(prod.discountPct !== undefined ? String(prod.discountPct) : '0');
    setOpeningStockInput(String(Number(prod.currentStock || 0)));
    setUnitInput(String(prod.unit || 'Piece'));
    setMinStockInput(String(Number(prod.minStockAlert ?? 5)));
    setRackLocationInput(String(prod.rackLocation || ''));
    const wMonths = Number(prod.warrantyMonths || 0);
    setWarrantyAvailable(wMonths > 0 || Boolean(prod.warrantyAvailable));
    setWarrantyMonthsInput(String(wMonths));
    setWarrantyNotesInput(String(prod.warrantyNotes || ''));
    setFormOpen(true);
  };

  const handleWebFilePick = (event: any) => {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(String(file.type || '').toLowerCase())) {
      setImageError(
        t(
          'Only JPG, JPEG, PNG and WEBP images are allowed.',
          'केवल JPG, JPEG, PNG और WEBP इमेज मान्य हैं।'
        )
      );
      return;
    }
    setImageError('');
    const objectUrl = URL.createObjectURL(file);
    setImageUriInput(objectUrl);
  };

  const handleSaveProductForm = () => {
    if (isSavingForm) return;
    setFormError('');

    const cleanName = prodName.trim();
    const sellRs = Number(sellPriceInput);
    const costRs =
      costPriceInput.trim() === ''
        ? Math.max(0, Math.round(sellRs * 0.75))
        : Number(costPriceInput);
    const mrpRs = mrpInput.trim() === '' ? undefined : Number(mrpInput);
    const gstVal = Number(gstRateInput || 0);
    const discVal = Number(discountInput || 0);
    const stockVal = Math.max(0, Number(openingStockInput || 0));
    const minAlertVal = Math.max(0, Number(minStockInput || 0));
    const wMonthsVal = warrantyAvailable
      ? Math.max(1, Number(warrantyMonthsInput || 12))
      : 0;
    const cleanSku = prodSku.trim() || generateAutoSku(prodCategory);

    if (!cleanName) {
      setFormError(t('Product Name is required.', 'प्रोडक्ट का नाम ज़रूरी है।'));
      return;
    }
    if (!Number.isFinite(sellRs) || sellRs <= 0) {
      setFormError(
        t('Enter a valid positive Selling Price (₹).', 'सही बिक्री मूल्य (₹) दर्ज करें।')
      );
      return;
    }
    if (
      costRs < 0 ||
      (mrpRs !== undefined && mrpRs < 0) ||
      gstVal < 0 ||
      discVal < 0
    ) {
      setFormError(
        t(
          'Prices, GST, and discounts cannot be negative.',
          'रेट, GST और डिस्काउंट नेगेटिव नहीं हो सकते।'
        )
      );
      return;
    }

    const duplicateSku = safeItems.find(
      (it) =>
        it.id !== editingProductId &&
        getProductSku(it).toLowerCase() === cleanSku.toLowerCase()
    );
    if (duplicateSku) {
      setFormError(
        t(
          `SKU "${cleanSku}" already exists on "${duplicateSku.name}".`,
          `SKU "${cleanSku}" पहले से "${duplicateSku.name}" पर मौजूद है।`
        )
      );
      return;
    }

    const trimmedImg = imageUriInput.trim();
    if (trimmedImg && !isAllowedImageUrl(trimmedImg)) {
      setImageError(
        t(
          'Use a valid JPG, JPEG, PNG or WEBP image URL or upload.',
          'मान्य JPG, JPEG, PNG या WEBP इमेज चुनें या URL डालें।'
        )
      );
      return;
    }

    setIsSavingForm(true);

    try {
      const finalPhoto =
        trimmedImg || getAutoProductPhoto(cleanName, prodCategory);

      if (editingProductId) {
        if (typeof updateProduct === 'function') {
          updateProduct(editingProductId, {
            name: cleanName,
            brand: prodBrand.trim() || 'Generic',
            category: prodCategory,
            subcategory: prodSubcategory.trim() || undefined,
            customCategory:
              prodCategory === 'other'
                ? prodCustomCategory.trim() || 'Other Electrical Items'
                : undefined,
            modelNumber: prodModelNo.trim() || undefined,
            sku: cleanSku,
            barcode: prodBarcode.trim() || undefined,
            description: prodDescription.trim() || undefined,
            imageUri: finalPhoto,
            imageOptions: {
              croppedSquare: cropSquare,
              compressed: compressImage,
            },
            costPricePaise: Math.round(costRs * 100),
            sellPricePaise: Math.round(sellRs * 100),
            mrpRupees: mrpRs,
            gstRate: gstVal,
            discountPct: discVal,
            unit: unitInput || 'Piece',
            minStockAlert: minAlertVal,
            rackLocation: rackLocationInput.trim() || undefined,
            warrantyAvailable,
            warrantyMonths: wMonthsVal,
            warrantyNotes: warrantyNotesInput.trim() || undefined,
            updatedAt: new Date().toISOString(),
          });
        }
      } else {
        if (typeof addNewProduct === 'function') {
          addNewProduct({
            name: cleanName,
            brand: prodBrand.trim() || 'Generic',
            imageUri: finalPhoto,
            category: prodCategory,
            subcategory: prodSubcategory.trim() || undefined,
            customCategory:
              prodCategory === 'other'
                ? prodCustomCategory.trim() || 'Other Electrical Items'
                : undefined,
            modelNumber: prodModelNo.trim() || undefined,
            sku: cleanSku,
            barcode: prodBarcode.trim() || undefined,
            description: prodDescription.trim() || undefined,
            costRupees: costRs,
            sellRupees: sellRs,
            mrpRupees: mrpRs,
            gstRate: gstVal,
            discountPct: discVal,
            openingStock: stockVal,
            unit: unitInput || 'Piece',
            minStockAlert: minAlertVal,
            rackLocation: rackLocationInput.trim() || undefined,
            warrantyAvailable,
            warrantyMonths: wMonthsVal,
            warrantyNotes: warrantyNotesInput.trim() || undefined,
          });
        }

        if (stockVal > 0) {
          setLocalMovements((prev) => [
            {
              id: `mov-${Date.now()}`,
              productId: cleanSku,
              date: new Date().toISOString().slice(0, 10),
              delta: stockVal,
              reason: t('Opening Stock', 'शुरुआती स्टॉक'),
              reference: cleanSku,
            },
            ...prev,
          ]);
        }
      }

      setFormOpen(false);
      setEditingProductId(null);
      setPage(1);
    } finally {
      setIsSavingForm(false);
    }
  };

  const openStockAdjustModal = (prod: any, mode: 'in' | 'out' = 'in') => {
    setStockModalProduct(prod);
    setStockDeltaType(mode);
    setStockQtyInput('1');
    setStockReasonInput('');
    setStockError('');
  };

  const handleApplyStockAdjustment = () => {
    if (!stockModalProduct) return;
    const qtyNum = Number(stockQtyInput);
    const reasonClean = stockReasonInput.trim();

    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setStockError(
        t('Enter a valid quantity greater than 0.', '0 से अधिक सही मात्रा दर्ज करें।')
      );
      return;
    }
    if (!reasonClean) {
      setStockError(
        t(
          'Reason is required for stock adjustment.',
          'स्टॉक बदलाव का कारण लिखना ज़रूरी है।'
        )
      );
      return;
    }

    const signedDelta = stockDeltaType === 'in' ? qtyNum : -qtyNum;
    const currentQty = Number(stockModalProduct.currentStock || 0);
    if (signedDelta < 0 && currentQty + signedDelta < 0) {
      setStockError(
        t('Stock cannot go below zero.', 'स्टॉक शून्य से कम नहीं हो सकता।')
      );
      return;
    }

    if (typeof adjustStock === 'function') {
      adjustStock(stockModalProduct.id, signedDelta, reasonClean);
    } else if (signedDelta > 0 && typeof restockProduct === 'function') {
      restockProduct(stockModalProduct.id, signedDelta);
    }

    setLocalMovements((prev) => [
      {
        id: `adj-${Date.now()}`,
        productId: stockModalProduct.id,
        date: new Date().toISOString().slice(0, 10),
        delta: signedDelta,
        reason: reasonClean,
        reference: `ADJ-${Date.now().toString().slice(-4)}`,
      },
      ...prev,
    ]);

    setStockModalProduct(null);
    setStockReasonInput('');
    setStockError('');
  };

  const hasLinkedRecords = (prod: any): boolean => {
    if (!prod) return false;
    const pid = String(prod.id || '');
    const pname = String(prod.name || '').toLowerCase();
    const inBills = safeBills.some(
      (b) =>
        String(b.productId || '') === pid ||
        (pname && String(b.productName || '').toLowerCase() === pname)
    );
    const inPurchases = safePurchases.some(
      (p) =>
        String(p.productId || '') === pid ||
        (pname && String(p.productName || '').toLowerCase() === pname)
    );
    return inBills || inPurchases || Number(prod.warrantyMonths || 0) > 0;
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    if (typeof archiveProduct === 'function') {
      archiveProduct(archiveTarget.id);
    } else if (typeof updateProduct === 'function') {
      updateProduct(archiveTarget.id, { archived: true });
    } else if (!hasLinkedRecords(archiveTarget) && typeof deleteProduct === 'function') {
      deleteProduct(archiveTarget.id);
    }
    setArchiveTarget(null);
  };

  const detailHistory = useMemo(() => {
    if (!detailProduct) {
      return {
        stockMoves: [] as StockLedgerEntry[],
        salesRows: [] as any[],
        purchaseRows: [] as any[],
        warrantyRows: [] as any[],
      };
    }
    const pid = String(detailProduct.id || '');
    const psku = getProductSku(detailProduct);
    const pname = String(detailProduct.name || '').toLowerCase();

    const salesRows = safeBills.filter(
      (b) =>
        String(b.productId || '') === pid ||
        (pname && String(b.productName || '').toLowerCase() === pname)
    );

    const purchaseRows = safePurchases.filter(
      (p) =>
        String(p.productId || '') === pid ||
        (pname && String(p.productName || '').toLowerCase() === pname)
    );

    const warrantyRows = salesRows.filter(
      (b) => Number(b.warrantyMonths || 0) > 0
    );

    const stockMoves: StockLedgerEntry[] = [
      ...localMovements.filter(
        (m) => m.productId === pid || m.productId === psku
      ),
      ...salesRows.map((s) => ({
        id: `sale-mv-${s.id}`,
        productId: pid,
        date: String(s.billDate || s.date || '').slice(0, 10) || '-',
        delta: -Math.max(1, Number(s.qty || 1)),
        reason: t('Completed Bill Sale', 'बिल बिक्री'),
        reference: String(s.billNo || s.id || '-'),
      })),
      ...purchaseRows.map((p) => ({
        id: `pur-mv-${p.id}`,
        productId: pid,
        date: String(p.date || '').slice(0, 10) || '-',
        delta: Math.max(1, Number(p.qty || 1)),
        reason: t('Received Purchase', 'खरीद आवक'),
        reference: String(p.purchaseNo || p.id || '-'),
      })),
    ];

    return { stockMoves, salesRows, purchaseRows, warrantyRows };
  }, [detailProduct, safeBills, safePurchases, localMovements, t]);

  const previewImageSrc = useMemo(() => {
    const clean = imageUriInput.trim();
    if (clean && isAllowedImageUrl(clean)) return clean;
    return getAutoProductPhoto(prodName || 'Product', prodCategory);
  }, [imageUriInput, prodName, prodCategory]);

  return (
    <View style={styles.rootStack}>
      {/* INVENTORY SUMMARY (4 CARDS) */}
      <View style={styles.summaryGrid}>
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.cardSmallLbl, { color: palette.muted }]}>
              {t('Total Products', 'कुल प्रोडक्ट्स')}
            </Text>
            <View style={[styles.iconTile, { backgroundColor: palette.blueTint }]}>
              <Package size={16} color={palette.blue} />
            </View>
          </View>
          <Text style={[styles.summaryNum, { color: palette.text }]}>
            {summaryStats.totalProducts}
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.cardSmallLbl, { color: palette.muted }]}>
              {t('Total Stock Units', 'कुल स्टॉक यूनिट')}
            </Text>
            <View style={[styles.iconTile, { backgroundColor: palette.blueTint }]}>
              <Boxes size={16} color={palette.blue} />
            </View>
          </View>
          <Text style={[styles.summaryNum, { color: palette.blue }]}>
            {summaryStats.totalStockUnits.toLocaleString('en-IN')}
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.cardSmallLbl, { color: palette.muted }]}>
              {t('Low Stock Products', 'कम स्टॉक प्रोडक्ट्स')}
            </Text>
            <View
              style={[
                styles.iconTile,
                { backgroundColor: 'rgba(217, 119, 6, 0.12)' },
              ]}
            >
              <AlertTriangle size={16} color={palette.orange} />
            </View>
          </View>
          <Text style={[styles.summaryNum, { color: palette.orange }]}>
            {summaryStats.lowStockCount}
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.cardSmallLbl, { color: palette.muted }]}>
              {t('Out of Stock Products', 'स्टॉक खत्म प्रोडक्ट्स')}
            </Text>
            <View
              style={[
                styles.iconTile,
                { backgroundColor: 'rgba(220, 38, 38, 0.12)' },
              ]}
            >
              <XCircle size={16} color={palette.red} />
            </View>
          </View>
          <Text style={[styles.summaryNum, { color: palette.red }]}>
            {summaryStats.outOfStockCount}
          </Text>
        </View>
      </View>

      {/* SEARCH, FILTERS, SORT & VIEW TOOLBAR */}
      <View
        style={[
          styles.toolbarCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.toolbarTopRow}>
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
                'Search name, brand, SKU or barcode...',
                'नाम, ब्रांड, SKU या बारकोड खोजें...'
              )}
              placeholderTextColor={palette.muted}
              value={searchText}
              onChangeText={(txt) => {
                setSearchText(txt);
                setPage(1);
              }}
            />
            {!!searchText && (
              <TouchableOpacity onPress={() => setSearchText('')}>
                <X size={15} color={palette.muted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.viewToggleGroup}>
            <TouchableOpacity
              style={[
                styles.viewIconBtn,
                {
                  backgroundColor:
                    viewMode === 'table' ? palette.blue : palette.cardSub,
                  borderColor:
                    viewMode === 'table' ? palette.blue : palette.border,
                },
              ]}
              onPress={() => setViewMode('table')}
              accessibilityLabel={t('Table view', 'टेबल व्यू')}
            >
              <List
                size={16}
                color={viewMode === 'table' ? '#FFFFFF' : palette.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.viewIconBtn,
                {
                  backgroundColor:
                    viewMode === 'grid' ? palette.blue : palette.cardSub,
                  borderColor:
                    viewMode === 'grid' ? palette.blue : palette.border,
                },
              ]}
              onPress={() => setViewMode('grid')}
              accessibilityLabel={t('Grid view', 'ग्रिड व्यू')}
            >
              <LayoutGrid
                size={16}
                color={viewMode === 'grid' ? '#FFFFFF' : palette.text}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.filterPillsWrap}>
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
                  styles.filterPill,
                  {
                    backgroundColor: active ? palette.blue : palette.cardSub,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => {
                  setCategoryFilter(c.id);
                  setPage(1);
                }}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : palette.text,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.toolbarBottomRow}>
          <View style={styles.filterPillsWrap}>
            {(
              [
                { id: 'all', label: t('All Stock', 'सभी स्टॉक') },
                { id: 'in_stock', label: t('In Stock', 'उपलब्ध') },
                { id: 'low_stock', label: t('Low Stock', 'कम स्टॉक') },
                { id: 'out_of_stock', label: t('Out of Stock', 'स्टॉक समाप्त') },
                { id: 'archived', label: t('Archived', 'संग्रहीत') },
              ] as { id: StockStatusFilter; label: string }[]
            ).map((st) => {
              const active = statusFilter === st.id;
              return (
                <TouchableOpacity
                  key={st.id}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? palette.blueTint : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => {
                    setStatusFilter(st.id);
                    setPage(1);
                  }}
                >
                  <Text
                    style={{
                      color: active ? palette.blue : palette.text,
                      fontSize: 12,
                      fontWeight: active ? '700' : '600',
                    }}
                  >
                    {st.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sortAndResetRow}>
            {availableBrands.length > 0 && (
              <TouchableOpacity
                style={[
                  styles.sortPill,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => {
                  if (brandFilter === 'all') {
                    setBrandFilter(availableBrands[0]);
                  } else {
                    const idx = availableBrands.indexOf(brandFilter);
                    setBrandFilter(
                      idx >= 0 && idx + 1 < availableBrands.length
                        ? availableBrands[idx + 1]
                        : 'all'
                    );
                  }
                  setPage(1);
                }}
              >
                <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>
                  {t('Brand:', 'ब्रांड:')}{' '}
                  {brandFilter === 'all' ? t('All', 'सभी') : brandFilter}
                </Text>
              </TouchableOpacity>
            )}

            {(
              [
                { id: 'recent', label: t('Recent', 'नवीनतम') },
                { id: 'name', label: t('Name', 'नाम') },
                { id: 'price', label: t('Price', 'रेट') },
                { id: 'stock', label: t('Stock', 'स्टॉक') },
              ] as { id: SortKey; label: string }[]
            ).map((s) => {
              const active = sortBy === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.sortPill,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setSortBy(s.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[
                styles.sortPill,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
              onPress={handleResetFilters}
            >
              <RotateCcw size={12} color={palette.muted} />
              <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '600' }}>
                {t('Reset', 'रीसेट')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* PRODUCT LISTING TABLE OR GRID */}
      {paginatedProducts.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Package size={32} color={palette.muted} />
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {t('No matching products found', 'कोई प्रोडक्ट नहीं मिला')}
          </Text>
          <Text style={[styles.subCaption, { color: palette.muted }]}>
            {t(
              'Try clearing filters or add a new product to inventory.',
              'फ़िल्टर हटाएं या नया प्रोडक्ट जोड़ें।'
            )}
          </Text>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: palette.blue, marginTop: 6 }]}
            onPress={openAddForm}
          >
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.primaryBtnLabel}>{t('Add Product', 'सामान जोड़ें')}</Text>
          </TouchableOpacity>
        </View>
      ) : viewMode === 'grid' ? (
        <View style={styles.cardsGrid}>
          {paginatedProducts.map((it) => {
            const st = getProductStockStatus(it);
            const sellRs = Number(it.sellPricePaise || 0) / 100;
            return (
              <View
                key={it.id}
                style={[
                  styles.gridItemCard,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View style={styles.gridTopRow}>
                  <View style={styles.gridIdentityLeft}>
                    <Image
                      source={{
                        uri:
                          it.imageUri ||
                          getAutoProductPhoto(it.name || '', it.category || 'other'),
                      }}
                      style={[styles.thumbImg, { borderColor: palette.border }]}
                      resizeMode="cover"
                    />
                    <View style={styles.gridTextStack}>
                      <Text
                        numberOfLines={1}
                        style={[styles.itemTitle, { color: palette.text }]}
                      >
                        {it.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.subCaption, { color: palette.muted }]}
                      >
                        {it.brand || 'Generic'} • {getProductSku(it)}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.gridStatusBadge,
                      { backgroundColor: st.bg, borderColor: st.color },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={{ color: st.color, fontSize: 11, fontWeight: '700' }}
                    >
                      {st.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={{ color: palette.blue, fontSize: 16, fontWeight: '700' }}>
                    {formatInr(sellRs)}
                  </Text>
                  <Text style={[styles.itemTitle, { color: palette.text }]}>
                    {Number(it.currentStock || 0)} {it.unit || 'Piece'}
                  </Text>
                </View>

                <View style={styles.actionRowWrap}>
                  <TouchableOpacity
                    style={[styles.miniActionBtn, { borderColor: palette.border }]}
                    onPress={() => {
                      setDetailProduct(it);
                      setDetailTab('overview');
                    }}
                  >
                    <Eye size={13} color={palette.text} />
                    <Text style={[styles.miniActionText, { color: palette.text }]}>
                      {t('Details', 'विवरण')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.miniActionBtn, { borderColor: palette.border }]}
                    onPress={() => openEditForm(it)}
                  >
                    <Edit3 size={13} color={palette.blue} />
                    <Text style={[styles.miniActionText, { color: palette.blue }]}>
                      {t('Edit', 'बदलें')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.miniActionBtn, { borderColor: palette.border }]}
                    onPress={() => openStockAdjustModal(it, 'in')}
                  >
                    <SlidersHorizontal size={13} color={palette.green} />
                    <Text style={[styles.miniActionText, { color: palette.green }]}>
                      {t('Stock', 'स्टॉक')}
                    </Text>
                  </TouchableOpacity>

                  {!it.archived && (
                    <TouchableOpacity
                      style={[styles.miniActionBtn, { borderColor: palette.border }]}
                      onPress={() => setArchiveTarget(it)}
                    >
                      <Archive size={13} color={palette.red} />
                      <Text style={[styles.miniActionText, { color: palette.red }]}>
                        {t('Archive', 'आर्काइव')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View
            style={[
              styles.tableCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View
              style={[
                styles.tableHeadRow,
                {
                  backgroundColor: palette.cardSub,
                  borderBottomColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.thCell, { width: 230, color: palette.muted }]}>
                {t('Product', 'प्रोडक्ट')}
              </Text>
              <Text style={[styles.thCell, { width: 120, color: palette.muted }]}>
                {t('Brand', 'ब्रांड')}
              </Text>
              <Text style={[styles.thCell, { width: 150, color: palette.muted }]}>
                {t('Category', 'कैटेगरी')}
              </Text>
              <Text style={[styles.thCell, { width: 105, color: palette.muted }]}>
                SKU
              </Text>
              <Text
                style={[
                  styles.thCell,
                  { width: 105, color: palette.muted, textAlign: 'right' },
                ]}
              >
                {t('Selling Price', 'बिक्री दर')}
              </Text>
              <Text
                style={[
                  styles.thCell,
                  { width: 110, color: palette.muted, textAlign: 'right' },
                ]}
              >
                {t('Current Stock', 'मौजूदा स्टॉक')}
              </Text>
              <Text style={[styles.thCell, { width: 105, color: palette.muted }]}>
                {t('Warranty', 'वारंटी')}
              </Text>
              <Text style={[styles.thCell, { width: 115, color: palette.muted }]}>
                {t('Status', 'स्थिति')}
              </Text>
              <Text
                style={[
                  styles.thCell,
                  { width: 195, color: palette.muted, textAlign: 'right' },
                ]}
              >
                {t('Actions', 'कार्रवाई')}
              </Text>
            </View>

            {paginatedProducts.map((it, idx) => {
              const st = getProductStockStatus(it);
              const sellRs = Number(it.sellPricePaise || 0) / 100;
              const warMo = Number(it.warrantyMonths || 0);
              const isLast = idx === paginatedProducts.length - 1;

              return (
                <View
                  key={it.id}
                  style={[
                    styles.tableRow,
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.border,
                    },
                  ]}
                >
                  <View style={[styles.inlineGap10, { width: 230 }]}>
                    <Image
                      source={{
                        uri:
                          it.imageUri ||
                          getAutoProductPhoto(it.name || '', it.category || 'other'),
                      }}
                      style={[styles.thumbImg, { borderColor: palette.border }]}
                      resizeMode="cover"
                    />
                    <Text
                      numberOfLines={2}
                      style={[styles.itemTitle, { color: palette.text, flex: 1 }]}
                    >
                      {it.name}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[styles.tdText, { width: 120, color: palette.text }]}
                  >
                    {it.brand || 'Generic'}
                  </Text>

                  <Text
                    numberOfLines={1}
                    style={[styles.tdText, { width: 150, color: palette.muted }]}
                  >
                    {getCategoryDisplayName(it.category || 'other', it.customCategory)}
                  </Text>

                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tdText,
                      { width: 105, color: palette.text, fontWeight: '600' },
                    ]}
                  >
                    {getProductSku(it)}
                  </Text>

                  <Text
                    style={[
                      styles.tdText,
                      {
                        width: 105,
                        color: palette.blue,
                        fontWeight: '700',
                        textAlign: 'right',
                      },
                    ]}
                  >
                    {formatInr(sellRs)}
                  </Text>

                  <Text
                    style={[
                      styles.tdText,
                      {
                        width: 110,
                        color: palette.text,
                        fontWeight: '700',
                        textAlign: 'right',
                      },
                    ]}
                  >
                    {Number(it.currentStock || 0)} {it.unit || 'Piece'}
                  </Text>

                  <Text style={[styles.tdText, { width: 105, color: palette.muted }]}>
                    {warMo > 0 ? `${warMo}M` : t('None', 'नहीं')}
                  </Text>

                  <View style={{ width: 115 }}>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: st.bg, borderColor: st.color },
                      ]}
                    >
                      <Text
                        style={{
                          color: st.color,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {st.label}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.rowActionsRight, { width: 195 }]}>
                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: palette.border }]}
                      onPress={() => {
                        setDetailProduct(it);
                        setDetailTab('overview');
                      }}
                      accessibilityLabel={t('View details', 'विवरण देखें')}
                    >
                      <Eye size={14} color={palette.text} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: palette.border }]}
                      onPress={() => openEditForm(it)}
                      accessibilityLabel={t('Edit product', 'प्रोडक्ट बदलें')}
                    >
                      <Edit3 size={14} color={palette.blue} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: palette.border }]}
                      onPress={() => openStockAdjustModal(it, 'in')}
                      accessibilityLabel={t('Adjust stock', 'स्टॉक बदलें')}
                    >
                      <SlidersHorizontal size={14} color={palette.green} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: palette.border }]}
                      onPress={() => {
                        setDetailProduct(it);
                        setDetailTab('stock_history');
                      }}
                      accessibilityLabel={t('Stock history', 'स्टॉक इतिहास')}
                    >
                      <History size={14} color={palette.muted} />
                    </TouchableOpacity>

                    {!it.archived && (
                      <TouchableOpacity
                        style={[styles.iconActionBtn, { borderColor: palette.border }]}
                        onPress={() => setArchiveTarget(it)}
                        accessibilityLabel={t('Archive product', 'प्रोडक्ट आर्काइव करें')}
                      >
                        <Archive size={14} color={palette.red} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {filteredProducts.length > 0 && (
        <View style={styles.paginationRow}>
          <Text style={[styles.subCaption, { color: palette.muted }]}>
            {t('Showing', 'दिखा रहे हैं')} {paginatedProducts.length}{' '}
            {t('of', 'में से')} {filteredProducts.length} •{' '}
            {t('Page', 'पेज')} {currentPage}/{totalPages}
          </Text>

          <View style={styles.inlineGap8}>
            <TouchableOpacity
              disabled={currentPage <= 1}
              style={[
                styles.pageBtn,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: currentPage <= 1 ? 0.5 : 1,
                },
              ]}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
            >
              <Text style={{ color: palette.text, fontSize: 12.5, fontWeight: '600' }}>
                {t('Prev', 'पिछला')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={currentPage >= totalPages}
              style={[
                styles.pageBtn,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: currentPage >= totalPages ? 0.5 : 1,
                },
              ]}
              onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <Text style={{ color: palette.text, fontSize: 12.5, fontWeight: '600' }}>
                {t('Next', 'अगला')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      <Modal
        visible={formOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFormOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.formModalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                {editingProductId
                  ? t('Edit Product', 'प्रोडक्ट बदलें')
                  : t('Add New Product', 'नया प्रोडक्ट जोड़ें')}
              </Text>
              <TouchableOpacity onPress={() => setFormOpen(false)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 540 }}
              contentContainerStyle={{ gap: 18 }}
              showsVerticalScrollIndicator={false}
            >
              <View
                style={[
                  styles.formSectionBox,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.formSecTitle, { color: palette.text }]}>
                  {t('A. Product Information', 'A. प्रोडक्ट की जानकारी')}
                </Text>

                <View style={styles.twoColForm}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.text }]}>
                      {t('Product Name *', 'प्रोडक्ट का नाम *')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={t('e.g. Havells FR Wire 90m', 'उदा. हैवेल्स फ्र वायर')}
                      placeholderTextColor={palette.muted}
                      value={prodName}
                      onChangeText={setProdName}
                    />
                  </View>

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Brand / Company', 'ब्रांड / कंपनी')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="Havells / Polycab / Anchor"
                      placeholderTextColor={palette.muted}
                      value={prodBrand}
                      onChangeText={setProdBrand}
                    />
                  </View>
                </View>

                <View style={styles.filterPillsWrap}>
                  {(
                    [
                      { id: 'wiring', label: 'Wiring & Accessories' },
                      { id: 'lighting', label: 'Lighting Items' },
                      { id: 'appliances', label: 'Electrical Appliances' },
                      { id: 'other', label: 'Other Electrical Items' },
                    ] as const
                  ).map((c) => {
                    const active = prodCategory === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: active ? palette.blue : palette.card,
                            borderColor: active ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => {
                          setProdCategory(c.id);
                          setProdSubcategory(SUBCATEGORIES_BY_CAT[c.id][0] || '');
                        }}
                      >
                        <Text
                          style={{
                            color: active ? '#FFFFFF' : palette.text,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.twoColForm}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Subcategory', 'सब-कैटेगरी')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={SUBCATEGORIES_BY_CAT[prodCategory][0]}
                      placeholderTextColor={palette.muted}
                      value={prodSubcategory}
                      onChangeText={setProdSubcategory}
                    />
                  </View>

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Model Number', 'मॉडल नंबर')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={t('Optional model no.', 'मॉडल नंबर')}
                      placeholderTextColor={palette.muted}
                      value={prodModelNo}
                      onChangeText={setProdModelNo}
                    />
                  </View>
                </View>

                <View style={styles.twoColForm}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.text }]}>
                      {t('SKU / Product Code', 'SKU / कोड')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={prodSku}
                      onChangeText={setProdSku}
                    />
                  </View>

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Barcode', 'बारकोड')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={t('Optional barcode', 'बारकोड')}
                      placeholderTextColor={palette.muted}
                      value={prodBarcode}
                      onChangeText={setProdBarcode}
                    />
                  </View>
                </View>

                {prodCategory === 'other' && (
                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Custom Category Label', 'कस्टम कैटेगरी नाम')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="Other Electrical Items"
                      placeholderTextColor={palette.muted}
                      value={prodCustomCategory}
                      onChangeText={setProdCustomCategory}
                    />
                  </View>
                )}

                <View style={styles.fieldCol}>
                  <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                    {t('Description', 'विवरण')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input44,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Optional specs or notes', 'अतिरिक्त जानकारी')}
                    placeholderTextColor={palette.muted}
                    value={prodDescription}
                    onChangeText={setProdDescription}
                  />
                </View>
              </View>

              <View
                style={[
                  styles.formSectionBox,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.formSecTitle, { color: palette.text }]}>
                  {t('B. Product Image', 'B. प्रोडक्ट फोटो')}
                </Text>

                <View style={styles.imagePreviewRow}>
                  <Image
                    source={{ uri: previewImageSrc }}
                    style={[styles.largePreviewImg, { borderColor: palette.border }]}
                    resizeMode="cover"
                  />

                  <View style={{ flex: 1, gap: 10 }}>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="https://... (JPG, PNG, WEBP)"
                      placeholderTextColor={palette.muted}
                      value={imageUriInput}
                      onChangeText={(txt) => {
                        setImageError('');
                        setImageUriInput(txt);
                      }}
                    />

                    <View style={styles.filterPillsWrap}>
                      {Platform.OS === 'web' && (
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '8px 12px',
                            borderRadius: 9,
                            border: '1px solid #2563EB',
                            backgroundColor: '#EFF6FF',
                            color: '#2563EB',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <ImagePlus size={14} color="#2563EB" />
                          <span>{t('Upload File', 'फाइल चुनें')}</span>
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={handleWebFilePick}
                            style={{ display: 'none' }}
                          />
                        </label>
                      )}

                      <TouchableOpacity
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: cropSquare ? palette.blueTint : palette.card,
                            borderColor: cropSquare ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => setCropSquare((c) => !c)}
                      >
                        <Text
                          style={{
                            color: cropSquare ? palette.blue : palette.text,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {t('1:1 Crop', '1:1 क्रॉप')}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: compressImage
                              ? palette.blueTint
                              : palette.card,
                            borderColor: compressImage ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => setCompressImage((c) => !c)}
                      >
                        <Text
                          style={{
                            color: compressImage ? palette.blue : palette.text,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {t('Auto Optimize', 'ऑप्टिमाइज़')}
                        </Text>
                      </TouchableOpacity>

                      {!!imageUriInput && (
                        <TouchableOpacity
                          style={[
                            styles.filterPill,
                            { borderColor: palette.red, backgroundColor: palette.card },
                          ]}
                          onPress={() => {
                            setImageUriInput('');
                            setImageError('');
                          }}
                        >
                          <Trash2 size={12} color={palette.red} />
                        </TouchableOpacity>
                      )}
                    </View>

                    {!!imageError && (
                      <Text style={{ color: palette.red, fontSize: 12, fontWeight: '600' }}>
                        {imageError}
                      </Text>
                    )}
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.formSectionBox,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.formSecTitle, { color: palette.text }]}>
                  {t('C. Pricing Information (INR)', 'C. मूल्य विवरण (₹)')}
                </Text>

                <View style={styles.threeColForm}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Purchase Price (₹)', 'खरीद रेट (₹)')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={palette.muted}
                      value={costPriceInput}
                      onChangeText={setCostPriceInput}
                    />
                  </View>

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.text }]}>
                      {t('Selling Price (₹) *', 'बिक्री रेट (₹) *')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={palette.muted}
                      value={sellPriceInput}
                      onChangeText={setSellPriceInput}
                    />
                  </View>

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('MRP (₹)', 'MRP (₹)')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="numeric"
                      placeholder={t('Optional', 'वैकल्पिक')}
                      placeholderTextColor={palette.muted}
                      value={mrpInput}
                      onChangeText={setMrpInput}
                    />
                  </View>
                </View>

                <View style={styles.twoColForm}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('GST Rate (%)', 'GST दर (%)')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="numeric"
                      value={gstRateInput}
                      onChangeText={setGstRateInput}
                    />
                  </View>

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Discount (%)', 'छूट (%)')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="numeric"
                      value={discountInput}
                      onChangeText={setDiscountInput}
                    />
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.formSectionBox,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.formSecTitle, { color: palette.text }]}>
                  {t('D. Inventory Information', 'D. स्टॉक विवरण')}
                </Text>

                <View style={styles.filterPillsWrap}>
                  {UNIT_OPTIONS.map((u) => {
                    const active = unitInput === u;
                    return (
                      <TouchableOpacity
                        key={u}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: active ? palette.blue : palette.card,
                            borderColor: active ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => setUnitInput(u)}
                      >
                        <Text
                          style={{
                            color: active ? '#FFFFFF' : palette.text,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {u}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.threeColForm}>
                  {!editingProductId && (
                    <View style={styles.fieldCol}>
                      <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                        {t('Opening Stock', 'शुरुआती स्टॉक')}
                      </Text>
                      <TextInput
                        style={[
                          styles.input44,
                          {
                            backgroundColor: palette.card,
                            borderColor: palette.border,
                            color: palette.text,
                          },
                        ]}
                        keyboardType="numeric"
                        value={openingStockInput}
                        onChangeText={setOpeningStockInput}
                      />
                    </View>
                  )}

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Min Stock Alert', 'मिनिमम स्टॉक अलर्ट')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="numeric"
                      value={minStockInput}
                      onChangeText={setMinStockInput}
                    />
                  </View>

                  <View style={styles.fieldCol}>
                    <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                      {t('Rack / Shelf', 'रैक / शेल्फ')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input44,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={t('Optional location', 'रैक नंबर')}
                      placeholderTextColor={palette.muted}
                      value={rackLocationInput}
                      onChangeText={setRackLocationInput}
                    />
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.formSectionBox,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.formSecTitle, { color: palette.text }]}>
                    {t('E. Warranty Information', 'E. वारंटी विवरण')}
                  </Text>

                  <View style={styles.inlineGap8}>
                    <TouchableOpacity
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: warrantyAvailable
                            ? palette.blue
                            : palette.card,
                          borderColor: warrantyAvailable
                            ? palette.blue
                            : palette.border,
                        },
                      ]}
                      onPress={() => {
                        setWarrantyAvailable(true);
                        if (Number(warrantyMonthsInput) <= 0) setWarrantyMonthsInput('12');
                      }}
                    >
                      <Text
                        style={{
                          color: warrantyAvailable ? '#FFFFFF' : palette.text,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {t('Yes', 'हाँ')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: !warrantyAvailable
                            ? palette.blue
                            : palette.card,
                          borderColor: !warrantyAvailable
                            ? palette.blue
                            : palette.border,
                        },
                      ]}
                      onPress={() => {
                        setWarrantyAvailable(false);
                        setWarrantyMonthsInput('0');
                      }}
                    >
                      <Text
                        style={{
                          color: !warrantyAvailable ? '#FFFFFF' : palette.text,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {t('No', 'नहीं')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {warrantyAvailable && (
                  <View style={styles.twoColForm}>
                    <View style={styles.fieldCol}>
                      <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                        {t('Warranty (Months)', 'वारंटी (महीने)')}
                      </Text>
                      <TextInput
                        style={[
                          styles.input44,
                          {
                            backgroundColor: palette.card,
                            borderColor: palette.border,
                            color: palette.text,
                          },
                        ]}
                        keyboardType="numeric"
                        value={warrantyMonthsInput}
                        onChangeText={setWarrantyMonthsInput}
                      />
                    </View>

                    <View style={styles.fieldCol}>
                      <Text style={[styles.fieldLbl, { color: palette.muted }]}>
                        {t('Warranty Notes', 'वारंटी नोट्स')}
                      </Text>
                      <TextInput
                        style={[
                          styles.input44,
                          {
                            backgroundColor: palette.card,
                            borderColor: palette.border,
                            color: palette.text,
                          },
                        ]}
                        placeholder={t('Brand / replacement terms', 'वारंटी शर्तें')}
                        placeholderTextColor={palette.muted}
                        value={warrantyNotesInput}
                        onChangeText={setWarrantyNotesInput}
                      />
                    </View>
                  </View>
                )}
              </View>

              {!!formError && (
                <View
                  style={[
                    styles.errorBox,
                    {
                      backgroundColor: 'rgba(220, 38, 38, 0.08)',
                      borderColor: palette.red,
                    },
                  ]}
                >
                  <AlertTriangle size={15} color={palette.red} />
                  <Text
                    style={{
                      color: palette.red,
                      fontSize: 12.5,
                      fontWeight: '600',
                      flex: 1,
                    }}
                  >
                    {formError}
                  </Text>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooterActions}>
              <TouchableOpacity
                disabled={isSavingForm}
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => setFormOpen(false)}
              >
                <Text style={{ color: palette.text, fontSize: 13.5, fontWeight: '600' }}>
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={isSavingForm}
                style={[
                  styles.primaryBtn,
                  { backgroundColor: isSavingForm ? palette.border : palette.blue },
                ]}
                onPress={handleSaveProductForm}
              >
                <Check size={16} color="#FFFFFF" />
                <Text style={styles.primaryBtnLabel}>
                  {isSavingForm
                    ? t('Saving...', 'सेव हो रहा है...')
                    : t('Save Product', 'प्रोडक्ट सेव करें')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* STOCK ADJUSTMENT MODAL */}
      <Modal
        visible={Boolean(stockModalProduct)}
        transparent
        animationType="fade"
        onRequestClose={() => setStockModalProduct(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.smallModalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                {t('Adjust Stock', 'स्टॉक समायोजन')}
              </Text>
              <TouchableOpacity onPress={() => setStockModalProduct(null)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.subCaption, { color: palette.muted }]}>
              {stockModalProduct?.name} • {t('Current:', 'मौजूदा:')}{' '}
              {Number(stockModalProduct?.currentStock || 0)}{' '}
              {stockModalProduct?.unit || 'Piece'}
            </Text>

            <View style={styles.inlineGap8}>
              <TouchableOpacity
                style={[
                  styles.filterPill,
                  {
                    backgroundColor:
                      stockDeltaType === 'in' ? palette.green : palette.cardSub,
                    borderColor:
                      stockDeltaType === 'in' ? palette.green : palette.border,
                  },
                ]}
                onPress={() => setStockDeltaType('in')}
              >
                <Text
                  style={{
                    color: stockDeltaType === 'in' ? '#FFFFFF' : palette.text,
                    fontSize: 12.5,
                    fontWeight: '700',
                  }}
                >
                  + {t('Stock In', 'स्टॉक जोड़ें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterPill,
                  {
                    backgroundColor:
                      stockDeltaType === 'out' ? palette.red : palette.cardSub,
                    borderColor:
                      stockDeltaType === 'out' ? palette.red : palette.border,
                  },
                ]}
                onPress={() => setStockDeltaType('out')}
              >
                <Text
                  style={{
                    color: stockDeltaType === 'out' ? '#FFFFFF' : palette.text,
                    fontSize: 12.5,
                    fontWeight: '700',
                  }}
                >
                  - {t('Stock Out', 'स्टॉक घटाएं')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.fieldCol}>
              <Text style={[styles.fieldLbl, { color: palette.text }]}>
                {t('Quantity *', 'मात्रा *')}
              </Text>
              <TextInput
                style={[
                  styles.input44,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                keyboardType="numeric"
                value={stockQtyInput}
                onChangeText={setStockQtyInput}
              />
            </View>

            <View style={styles.fieldCol}>
              <Text style={[styles.fieldLbl, { color: palette.text }]}>
                {t('Reason (Required) *', 'कारण (ज़रूरी) *')}
              </Text>
              <TextInput
                style={[
                  styles.input44,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                placeholder={t(
                  'e.g. Damaged coil / physical count',
                  'उदा. फिजिकल काउंट / डैमेज'
                )}
                placeholderTextColor={palette.muted}
                value={stockReasonInput}
                onChangeText={setStockReasonInput}
              />
            </View>

            {!!stockError && (
              <Text style={{ color: palette.red, fontSize: 12, fontWeight: '600' }}>
                {stockError}
              </Text>
            )}

            <View style={styles.modalFooterActions}>
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => setStockModalProduct(null)}
              >
                <Text style={{ color: palette.text, fontSize: 13, fontWeight: '600' }}>
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                onPress={handleApplyStockAdjustment}
              >
                <Text style={styles.primaryBtnLabel}>
                  {t('Update Stock', 'स्टॉक अपडेट करें')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* PRODUCT DETAILS MODAL */}
      <Modal
        visible={Boolean(detailProduct)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailProduct(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.formModalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.inlineGap10}>
                <Image
                  source={{
                    uri:
                      detailProduct?.imageUri ||
                      getAutoProductPhoto(
                        detailProduct?.name || '',
                        detailProduct?.category || 'other'
                      ),
                  }}
                  style={[styles.thumbImg, { borderColor: palette.border }]}
                  resizeMode="cover"
                />
                <View>
                  <Text style={[styles.sectionTitle, { color: palette.text }]}>
                    {detailProduct?.name}
                  </Text>
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {detailProduct?.brand || 'Generic'} • SKU:{' '}
                    {detailProduct ? getProductSku(detailProduct) : '-'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity onPress={() => setDetailProduct(null)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <View style={styles.filterPillsWrap}>
              {(
                [
                  { id: 'overview', label: t('Overview', 'ओवरव्यू') },
                  { id: 'stock_history', label: t('Stock History', 'स्टॉक हिस्ट्री') },
                  { id: 'purchase_history', label: t('Purchases', 'खरीद') },
                  { id: 'sales_history', label: t('Sales', 'बिक्री') },
                  { id: 'warranty_history', label: t('Warranty', 'वारंटी') },
                ] as { id: DetailTab; label: string }[]
              ).map((tb) => {
                const active = detailTab === tb.id;
                return (
                  <TouchableOpacity
                    key={tb.id}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active ? palette.blue : palette.cardSub,
                        borderColor: active ? palette.blue : palette.border,
                      },
                    ]}
                    onPress={() => setDetailTab(tb.id)}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : palette.text,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {tb.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {detailTab === 'overview' && detailProduct && (
              <View
                style={[
                  styles.formSectionBox,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t('Category / Subcategory', 'कैटेगरी')}
                  </Text>
                  <Text style={[styles.itemTitle, { color: palette.text }]}>
                    {getCategoryDisplayName(
                      detailProduct.category || 'other',
                      detailProduct.customCategory
                    )}
                    {detailProduct.subcategory ? ` • ${detailProduct.subcategory}` : ''}
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t('Purchase Price (Owner)', 'खरीद रेट')}
                  </Text>
                  <Text style={[styles.itemTitle, { color: palette.text }]}>
                    {formatInr(Number(detailProduct.costPricePaise || 0) / 100)}
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t('Selling Price', 'बिक्री रेट')}
                  </Text>
                  <Text style={{ color: palette.blue, fontSize: 14.5, fontWeight: '700' }}>
                    {formatInr(Number(detailProduct.sellPricePaise || 0) / 100)}
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t('Current Stock / Min Alert', 'स्टॉक / मिनिमम अलर्ट')}
                  </Text>
                  <Text style={[styles.itemTitle, { color: palette.text }]}>
                    {Number(detailProduct.currentStock || 0)}{' '}
                    {detailProduct.unit || 'Piece'} (Min:{' '}
                    {Number(detailProduct.minStockAlert ?? 5)})
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t('Warranty', 'वारंटी')}
                  </Text>
                  <Text style={[styles.itemTitle, { color: palette.text }]}>
                    {Number(detailProduct.warrantyMonths || 0) > 0
                      ? `${detailProduct.warrantyMonths} ${t('Months', 'महीने')}`
                      : t('No Warranty', 'बिना वारंटी')}
                  </Text>
                </View>

                {!!detailProduct.barcode && (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.subCaption, { color: palette.muted }]}>
                      {t('Barcode', 'बारकोड')}
                    </Text>
                    <Text style={[styles.itemTitle, { color: palette.text }]}>
                      {detailProduct.barcode}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {detailTab === 'stock_history' && (
              <View style={{ gap: 8 }}>
                {detailHistory.stockMoves.length === 0 ? (
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t(
                      'No stock movement records found.',
                      'कोई स्टॉक मूवमेंट रिकॉर्ड नहीं मिला।'
                    )}
                  </Text>
                ) : (
                  detailHistory.stockMoves.map((mv) => (
                    <View
                      key={mv.id}
                      style={[
                        styles.historyRow,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                    >
                      <View>
                        <Text style={[styles.itemTitle, { color: palette.text }]}>
                          {mv.reason}
                        </Text>
                        <Text style={[styles.subCaption, { color: palette.muted }]}>
                          {mv.date} • {mv.reference}
                        </Text>
                      </View>
                      <Text
                        style={{
                          color: mv.delta >= 0 ? palette.green : palette.red,
                          fontSize: 14,
                          fontWeight: '700',
                        }}
                      >
                        {mv.delta >= 0 ? `+${mv.delta}` : mv.delta}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            )}

            {detailTab === 'sales_history' && (
              <View style={{ gap: 8 }}>
                {detailHistory.salesRows.length === 0 ? (
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t(
                      'No sales recorded for this product yet.',
                      'इस प्रोडक्ट की कोई बिक्री दर्ज नहीं है।'
                    )}
                  </Text>
                ) : (
                  detailHistory.salesRows.map((s) => (
                    <View
                      key={s.id}
                      style={[
                        styles.historyRow,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.itemTitle, { color: palette.text }]}>
                        {s.billNo || s.id} • {Number(s.qty || 1)}{' '}
                        {detailProduct?.unit || 'pc'}
                      </Text>
                      <Text
                        style={{
                          color: palette.blue,
                          fontSize: 13.5,
                          fontWeight: '700',
                        }}
                      >
                        {formatInr(Number(s.totalPaise || 0) / 100)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            )}

            {detailTab === 'purchase_history' && (
              <View style={{ gap: 8 }}>
                {detailHistory.purchaseRows.length === 0 ? (
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t(
                      'No purchase records for this product yet.',
                      'इस प्रोडक्ट की कोई खरीद दर्ज नहीं है।'
                    )}
                  </Text>
                ) : (
                  detailHistory.purchaseRows.map((p) => (
                    <View
                      key={p.id}
                      style={[
                        styles.historyRow,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.itemTitle, { color: palette.text }]}>
                        {p.purchaseNo || p.id} • {Number(p.qty || 1)}{' '}
                        {detailProduct?.unit || 'pc'}
                      </Text>
                      <Text
                        style={{
                          color: palette.green,
                          fontSize: 13.5,
                          fontWeight: '700',
                        }}
                      >
                        {formatInr(Number(p.totalPaise || 0) / 100)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            )}

            {detailTab === 'warranty_history' && (
              <View style={{ gap: 8 }}>
                {detailHistory.warrantyRows.length === 0 ? (
                  <Text style={[styles.subCaption, { color: palette.muted }]}>
                    {t('No warranty records for this product.', 'कोई वारंटी रिकॉर्ड नहीं है।')}
                  </Text>
                ) : (
                  detailHistory.warrantyRows.map((w) => (
                    <View
                      key={w.id}
                      style={[
                        styles.historyRow,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.itemTitle, { color: palette.text }]}>
                        {w.billNo || w.id}
                      </Text>
                      <Text
                        style={{
                          color: palette.green,
                          fontSize: 12.5,
                          fontWeight: '700',
                        }}
                      >
                        {Number(w.warrantyMonths || 0)}M
                      </Text>
                    </View>
                  ))
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ARCHIVE CONFIRMATION MODAL */}
      <Modal
        visible={Boolean(archiveTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setArchiveTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.smallModalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.inlineGap10}>
              <Archive size={20} color={palette.red} />
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                {t('Archive Product', 'प्रोडक्ट आर्काइव करें')}
              </Text>
            </View>

            <Text style={[styles.subCaption, { color: palette.muted }]}>
              {hasLinkedRecords(archiveTarget)
                ? t(
                    `"${archiveTarget?.name}" has existing records. Archiving hides it from new sales while preserving history.`,
                    `"${archiveTarget?.name}" का पुराना रिकॉर्ड मौजूद है। आर्काइव करने से यह नए बिल में नहीं दिखेगा पर इतिहास सुरक्षित रहेगा।`
                  )
                : t(
                    `Archive "${archiveTarget?.name}" and remove it from active catalog?`,
                    `क्या आप "${archiveTarget?.name}" को आर्काइव करना चाहते हैं?`
                  )}
            </Text>

            <View style={styles.modalFooterActions}>
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => setArchiveTarget(null)}
              >
                <Text style={{ color: palette.text, fontSize: 13, fontWeight: '600' }}>
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.dangerBtn, { backgroundColor: palette.red }]}
                onPress={handleConfirmArchive}
              >
                <Text style={styles.primaryBtnLabel}>{t('Archive', 'आर्काइव करें')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  rootStack: {
    gap: 14,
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
  inlineGap10: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  subCaption: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  itemTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  cardSmallLbl: {
    fontSize: 12.5,
    fontWeight: '500',
  },

  primaryBtn: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtn: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtn: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  summaryCard: {
    flex: 1,
    minWidth: 205,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  iconTile: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryNum: {
    fontSize: 23,
    fontWeight: '700',
  },

  toolbarCard: {
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    gap: 10,
  },
  toolbarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  searchBox: {
    flex: 1,
    minWidth: 260,
    height: 42,
    borderRadius: 11,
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
  viewToggleGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  viewIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toolbarBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  sortAndResetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  tableCard: {
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 8,
  },
  thCell: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  tdText: {
    fontSize: 13,
    fontWeight: '500',
  },
  thumbImg: {
    width: 40,
    height: 40,
    borderRadius: 9,
    borderWidth: 1,
    backgroundColor: '#E2E8F0',
    flexShrink: 0,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  rowActionsRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  gridItemCard: {
    flex: 1,
    minWidth: 270,
    maxWidth: 380,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    overflow: 'hidden',
  },
  gridTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  gridIdentityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  gridTextStack: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  gridStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
    flexShrink: 0,
  },
  actionRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniActionBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniActionText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  emptyCard: {
    padding: 36,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  pageBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  formModalCard: {
    width: '100%',
    maxWidth: 740,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  smallModalCard: {
    width: '100%',
    maxWidth: 440,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  formSectionBox: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  formSecTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  twoColForm: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  threeColForm: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  fieldCol: {
    flex: 1,
    minWidth: 165,
    gap: 5,
  },
  fieldLbl: {
    fontSize: 12,
    fontWeight: '600',
  },
  input44: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  imagePreviewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    alignItems: 'center',
  },
  largePreviewImg: {
    width: 84,
    height: 84,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: '#E2E8F0',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalFooterActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 6,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
});