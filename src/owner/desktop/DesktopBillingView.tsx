import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import {
  Search,
  CheckCircle2,
  X,
  FileText,
  MessageCircle,
  Plus,
  Trash2,
  UserCheck,
  PackagePlus,
  Minus,
  RotateCcw,
  ShoppingBag,
  ArrowDownRight,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import {
  useInventory,
  PaymentMode,
  BillingRecord,
} from '../../context/InventoryContext';
import {
  openReceiptPdfOrPrint,
  sendReceiptToCustomerWhatsApp,
} from '../../utils/receiptShare';
import {
  getAutoProductPhoto,
  ProductCategoryKey,
} from '../../utils/catalogImages';

interface BillingPalette {
  card: string;
  cardSub: string;
  border: string;
  text: string;
  muted: string;
  blue: string;
  blueTint: string;
  green: string;
  greenTint: string;
  orange: string;
  red: string;
}

interface BillCartLine {
  key: string;
  product: any;
  qty: number;
  rateInput: string;
  warrantyInput: string;
}

const getTodayIso = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getExpiryPreview = (dateStr: string, months: number): string => {
  if (!months || months <= 0) return 'No Warranty';
  const ms = Date.parse(dateStr);
  const dt = new Date(Number.isNaN(ms) ? Date.now() : ms);
  dt.setMonth(dt.getMonth() + months);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const DesktopBillingView: React.FC<{
  palette: BillingPalette;
  shopName: string;
  shopPhone: string;
  billPrefix: string;
  autoWhatsappPrompt: boolean;
}> = ({ palette, shopName, shopPhone, billPrefix, autoWhatsappPrompt }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;
  const {
    items,
    bills,
    customers,
    recordSaleAndBill,
    addNewProduct,
    isWarrantyExpired,
  } = invCtx;

  const rootScrollRef = useRef<any>(null);
  const [billingAnchorY, setBillingAnchorY] = useState<number>(420);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const [searchQuery, setSearchQuery] = useState('');
  const [billingCat, setBillingCat] = useState<'all' | ProductCategoryKey>('all');
  const [selectedProdId, setSelectedProdId] = useState<string>(items?.[0]?.id || 'p1');
  const activeProd = (items || []).find((i: any) => i.id === selectedProdId) || items?.[0];

  // Quick unlisted product drawer
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickRate, setQuickRate] = useState('');
  const [quickQty, setQuickQty] = useState('1');
  const [quickCategory, setQuickCategory] = useState<ProductCategoryKey>('other');
  const [quickWarranty, setQuickWarranty] = useState('12');
  const [saveQuickToStock, setSaveQuickToStock] = useState(true);

  // Cart & Billing states
  const [cartLines, setCartLines] = useState<BillCartLine[]>([]);
  const [previewRateInput, setPreviewRateInput] = useState<string>('');
  const [previewWarrantyInput, setPreviewWarrantyInput] = useState<string>('');

  const [billDate, setBillDate] = useState<string>(getTodayIso());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [custName, setCustName] = useState<string>('');
  const [custPhone, setCustPhone] = useState<string>('');
  const [custAddress, setCustAddress] = useState<string>('');
  const [paidInput, setPaidInput] = useState<string>('');
  const [selectedBill, setSelectedBill] = useState<BillingRecord | null>(bills?.[0] || null);

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const getProductPhotoSrc = (it: any): string => {
    const idKey = String(it?.id || it?.name || '');
    if (brokenThumbs[idKey]) {
      return getAutoProductPhoto('', it?.category || 'other');
    }
    return it?.imageUri || getAutoProductPhoto(it?.name || '', it?.category || 'other');
  };

  const markThumbBroken = (key: string) => {
    setBrokenThumbs((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const scrollToFinalBilling = () => {
    if (typeof rootScrollRef.current?.scrollTo === 'function') {
      rootScrollRef.current.scrollTo({
        y: Math.max(0, billingAnchorY - 12),
        animated: true,
      });
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (items || []).filter((it: any) => {
      const catOk = billingCat === 'all' || it.category === billingCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.brand.toLowerCase().includes(q) ||
        it.quality.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, billingCat]);

  const handleSelectProduct = (prod: any) => {
    setSelectedProdId(prod.id);
    setPreviewRateInput(String((prod.sellPricePaise || 0) / 100));
    setPreviewWarrantyInput(String(prod.warrantyMonths || 0));
  };

  const addProductToCart = (prod: any, qtyToAdd = 1) => {
    if (!prod) return;
    const defaultRate = String((prod.sellPricePaise || 0) / 100);
    const defaultWarranty = String(prod.warrantyMonths || 0);
    const existing = cartLines.find((x) => x.product.id === prod.id);
    const totalDesiredQty = (existing ? existing.qty : 0) + qtyToAdd;

    if (prod.currentStock < totalDesiredQty) {
      Alert.alert(
        t('Stock Limit Reached', 'स्टॉक सीमा पार'),
        `${prod.name}: ${t('Only', 'केवल')} ${prod.currentStock} ${prod.unit} ${t('available in stock.', 'स्टॉक में मौजूद है।')}`
      );
      return;
    }

    setSelectedProdId(prod.id);
    setPreviewRateInput(defaultRate);
    setPreviewWarrantyInput(defaultWarranty);

    setCartLines((prev) => {
      const idx = prev.findIndex((x) => x.product.id === prod.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qtyToAdd };
        return next;
      }
      return [
        ...prev,
        {
          key: `${prod.id}-${Date.now()}`,
          product: prod,
          qty: qtyToAdd,
          rateInput: defaultRate,
          warrantyInput: defaultWarranty,
        },
      ];
    });
    setPaidInput('');
  };

  const handleUpdateQty = (lineKey: string, delta: number) => {
    setCartLines((prev) =>
      prev
        .map((ln) => {
          if (ln.key !== lineKey) return ln;
          const nextQty = ln.qty + delta;
          if (nextQty <= 0) return null;
          if (delta > 0 && ln.product.currentStock < nextQty) {
            Alert.alert(
              t('Stock Limit', 'स्टॉक सीमा'),
              `${ln.product.name} ${t('has only', 'के पास केवल')} ${ln.product.currentStock} ${ln.product.unit} ${t('left.', 'बचे हैं।')}`
            );
            return ln;
          }
          return { ...ln, qty: nextQty };
        })
        .filter(Boolean) as BillCartLine[]
    );
  };

  const handleChangeLineRate = (lineKey: string, nextVal: string) => {
    const cleaned = nextVal.replace(/[^0-9.]/g, '');
    setCartLines((prev) =>
      prev.map((ln) => (ln.key === lineKey ? { ...ln, rateInput: cleaned } : ln))
    );
  };

  const handleChangeLineWarranty = (lineKey: string, nextVal: string) => {
    const cleaned = nextVal.replace(/[^0-9]/g, '');
    setCartLines((prev) =>
      prev.map((ln) => (ln.key === lineKey ? { ...ln, warrantyInput: cleaned } : ln))
    );
  };

  const handleRemoveLine = (lineKey: string) => {
    setCartLines((prev) => prev.filter((ln) => ln.key !== lineKey));
  };

  const handleResetAll = () => {
    setCartLines([]);
    setPreviewRateInput('');
    setPreviewWarrantyInput('');
    setCustName('');
    setCustPhone('');
    setCustAddress('');
    setPaidInput('');
  };

  const handleQuickAddItem = () => {
    const cleanTitle = quickName.trim();
    const rate = Number(quickRate);
    const qty = Math.max(1, Number(quickQty) || 1);
    const war = Math.max(0, Number(quickWarranty) || 0);

    if (!cleanTitle || !Number.isFinite(rate) || rate <= 0) {
      Alert.alert(
        t('Missing Info', 'अधूरी जानकारी'),
        t('Enter valid item name and selling price ₹.', 'सही नाम और बिक्री रेट डालें।')
      );
      return;
    }

    const photoUri = getAutoProductPhoto(cleanTitle, quickCategory);
    let targetProduct: any = null;

    if (saveQuickToStock && typeof addNewProduct === 'function') {
      const created = addNewProduct({
        name: cleanTitle,
        brand: 'Counter',
        imageUri: photoUri,
        category: quickCategory,
        quality: 'Standard',
        unit: 'Piece',
        costRupees: Math.max(1, Math.round(rate * 0.75)),
        sellRupees: rate,
        openingStock: Math.max(qty, 1),
        warrantyMonths: war,
      });
      targetProduct = created || {
        id: `quick-${Date.now()}`,
        name: cleanTitle,
        brand: 'Counter',
        category: quickCategory,
        quality: 'Standard',
        unit: 'Piece',
        imageUri: photoUri,
        costPricePaise: Math.round(rate * 0.75 * 100),
        sellPricePaise: Math.round(rate * 100),
        currentStock: qty,
        warrantyMonths: war,
      };
    } else {
      targetProduct = {
        id: `quick-${Date.now()}`,
        name: cleanTitle,
        brand: 'Counter',
        category: quickCategory,
        quality: 'Standard',
        unit: 'Piece',
        imageUri: photoUri,
        costPricePaise: Math.round(rate * 0.75 * 100),
        sellPricePaise: Math.round(rate * 100),
        currentStock: qty,
        warrantyMonths: war,
      };
    }

    setCartLines((prev) => [
      ...prev,
      {
        key: `${targetProduct.id}-${Date.now()}`,
        product: targetProduct,
        qty,
        rateInput: String(rate),
        warrantyInput: String(war),
      },
    ]);

    setQuickName('');
    setQuickRate('');
    setQuickQty('1');
    setQuickWarranty('12');
    setPaidInput('');
    setShowQuickAdd(false);
  };

  const activeBillLines: BillCartLine[] = useMemo(() => {
    if (cartLines.length > 0) return cartLines;
    if (!activeProd) return [];
    const defRate = String((activeProd.sellPricePaise || 0) / 100);
    const defWar = String(activeProd.warrantyMonths || 0);
    return [
      {
        key: `preview-${activeProd.id}`,
        product: activeProd,
        qty: 1,
        rateInput: previewRateInput !== '' ? previewRateInput : defRate,
        warrantyInput: previewWarrantyInput !== '' ? previewWarrantyInput : defWar,
      },
    ];
  }, [cartLines, activeProd, previewRateInput, previewWarrantyInput]);

  const getLineRateNum = (ln: BillCartLine) => Math.max(0, Number(ln.rateInput) || 0);
  const getLineWarrantyNum = (ln: BillCartLine) =>
    Math.max(0, Number(ln.warrantyInput) || 0);

  const subtotalBaseRupees = useMemo(
    () =>
      activeBillLines.reduce(
        (sum, ln) => sum + ln.qty * ((ln.product?.sellPricePaise || 0) / 100),
        0
      ),
    [activeBillLines]
  );

  const liveTotalRupees = useMemo(
    () => activeBillLines.reduce((sum, ln) => sum + ln.qty * getLineRateNum(ln), 0),
    [activeBillLines]
  );

  const liveTotalPaise = Math.round(liveTotalRupees * 100);
  const paidRupees =
    paidInput === '' ? liveTotalRupees : Math.max(0, Number(paidInput) || 0);
  const dueRupees = Math.max(
    0,
    Math.round((liveTotalRupees - paidRupees) * 100) / 100
  );
  const rateDiff = Math.round((liveTotalRupees - subtotalBaseRupees) * 100) / 100;

  const handleConfirmSale = () => {
    if (activeBillLines.length === 0) return;

    const cleanName = custName.trim();
    const cleanPhone = custPhone.replace(/\D/g, '');
    const cleanAddress = custAddress.trim();

    if (!cleanName || cleanPhone.length < 10) {
      Alert.alert(
        t('Name & Phone Required', 'ग्राहक का नाम और 10-अंकों का नंबर ज़रूरी है'),
        t(
          'Please enter Customer Name and a valid 10-digit Phone Number.',
          'कृपया ग्राहक का नाम और सही 10-अंकों का मोबाइल नंबर दर्ज करें।'
        )
      );
      return;
    }

    let lastCreatedBill: BillingRecord | null = null;
    let remainingPaid = paidRupees;

    for (let i = 0; i < activeBillLines.length; i++) {
      const ln = activeBillLines[i];
      const lineRate = getLineRateNum(ln);
      const lineWar = getLineWarrantyNum(ln);
      const lineTotal = ln.qty * lineRate;
      const linePaid = Math.min(lineTotal, Math.max(0, remainingPaid));
      remainingPaid = Math.max(0, remainingPaid - linePaid);

      const res = recordSaleAndBill({
        productId: ln.product.id,
        qty: ln.qty,
        sellRateRupees: lineRate,
        paidRupees: linePaid,
        paymentMode,
        billDateInput: billDate,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerAddress: cleanAddress,
        warrantyMonths: lineWar,
      });

      if (!res.ok) {
        Alert.alert(t('Billing Error', 'बिलिंग त्रुटि'), res.message || '');
        return;
      }

      if (res.bill) {
        lastCreatedBill = {
          ...res.bill,
          billNo: `${(billPrefix || 'BILL').trim()}-${res.bill.billNo.replace(/^[A-Z]+-/, '')}`,
        };
      }
    }

    if (lastCreatedBill) {
      setSelectedBill(lastCreatedBill);
    }

    handleResetAll();

    const statusLabel =
      lastCreatedBill && lastCreatedBill.warrantyMonths > 0
        ? isWarrantyExpired(lastCreatedBill)
          ? t('Warranty Completed', 'वारंटी समाप्त')
          : t('Warranty Active', 'वारंटी चालू')
        : t('No Warranty', 'कोई वारंटी नहीं');

    if (autoWhatsappPrompt && lastCreatedBill && lastCreatedBill.customerPhone) {
      Alert.alert(
        t('Bill Confirmed', 'बिल कन्फर्म'),
        `${cleanName} • ${formatINR(liveTotalPaise)}`,
        [
          {
            text: t('Send WhatsApp Receipt', 'व्हाट्सएप रसीद भेजें'),
            onPress: () => sendReceiptToCustomerWhatsApp(lastCreatedBill!, statusLabel),
          },
          { text: t('Done', 'ठीक है'), style: 'cancel' },
        ]
      );
    } else {
      Alert.alert(
        t('Bill Confirmed', 'बिल कन्फर्म'),
        `${cleanName} • ${formatINR(liveTotalPaise)}`
      );
    }
  };

  const currentReceipt = selectedBill || bills?.[0] || null;
  const receiptExpired = currentReceipt ? isWarrantyExpired(currentReceipt) : false;
  const receiptStatusLabel = receiptExpired
    ? t('Warranty Completed', 'वारंटी समाप्त')
    : t('Warranty Active', 'वारंटी चालू');

  const savedCustomers: any[] = Array.isArray(customers) ? customers.slice(0, 5) : [];
  const recentBills: BillingRecord[] = Array.isArray(bills) ? bills.slice(0, 4) : [];

  return (
    <ScrollView
      ref={rootScrollRef}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 20, paddingBottom: 12 }}
    >
      <View style={styles.sectionRow}>
        <View style={[styles.catalogBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeaderFlex}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('1. Select Products', '1. सामान चुनें')} ({filteredCatalog.length})
            </Text>

            <TouchableOpacity
              style={[
                styles.quickAddToggleBtn,
                {
                  backgroundColor: showQuickAdd ? palette.blue : palette.blueTint,
                  borderColor: palette.blue,
                },
              ]}
              onPress={() => setShowQuickAdd((prev) => !prev)}
            >
              <PackagePlus size={14} color={showQuickAdd ? '#FFFFFF' : palette.blue} />
              <Text
                style={{
                  color: showQuickAdd ? '#FFFFFF' : palette.blue,
                  fontSize: 12,
                  fontWeight: '800',
                }}
              >
                {t('+ Quick Item', '+ क्विक आइटम')}
              </Text>
            </TouchableOpacity>
          </View>

          {showQuickAdd && (
            <View
              style={[
                styles.quickAddBox,
                { backgroundColor: palette.cardSub, borderColor: palette.blue },
              ]}
            >
              <View style={styles.cardHeaderFlex}>
                <Text style={[styles.itemBold, { color: palette.text }]}>
                  {t('Add Unlisted Item', 'बिना स्टॉक वाला सामान जोड़ें')}
                </Text>
                <TouchableOpacity onPress={() => setShowQuickAdd(false)}>
                  <X size={16} color={palette.muted} />
                </TouchableOpacity>
              </View>

              <View style={styles.wrapRow}>
                <TextInput
                  style={[
                    styles.inputClean,
                    { flex: 1.5, minWidth: 160, backgroundColor: palette.card, borderColor: palette.border, color: palette.text },
                  ]}
                  placeholder={t('Item Name', 'सामान का नाम')}
                  placeholderTextColor={palette.muted}
                  value={quickName}
                  onChangeText={setQuickName}
                />
                <TextInput
                  style={[
                    styles.inputClean,
                    { width: 100, backgroundColor: palette.card, borderColor: palette.border, color: palette.text },
                  ]}
                  placeholder={t('Rate ₹', 'रेट ₹')}
                  placeholderTextColor={palette.muted}
                  keyboardType="numeric"
                  value={quickRate}
                  onChangeText={setQuickRate}
                />
                <TextInput
                  style={[
                    styles.inputClean,
                    { width: 75, backgroundColor: palette.card, borderColor: palette.border, color: palette.text },
                  ]}
                  placeholder={t('Qty', 'मात्रा')}
                  placeholderTextColor={palette.muted}
                  keyboardType="numeric"
                  value={quickQty}
                  onChangeText={setQuickQty}
                />
                <TextInput
                  style={[
                    styles.inputClean,
                    { width: 95, backgroundColor: palette.card, borderColor: palette.border, color: palette.text },
                  ]}
                  placeholder={t('War (Mo)', 'वारंटी')}
                  placeholderTextColor={palette.muted}
                  keyboardType="numeric"
                  value={quickWarranty}
                  onChangeText={setQuickWarranty}
                />
              </View>

              <View style={styles.cardHeaderFlex}>
                <View style={styles.wrapRow}>
                  {(
                    [
                      { id: 'wiring', en: 'Wiring', hi: 'वायरिंग' },
                      { id: 'lighting', en: 'Lighting', hi: 'लाइटिंग' },
                      { id: 'appliances', en: 'Appliances', hi: 'उपकरण' },
                      { id: 'other', en: 'Other', hi: 'अन्य' },
                    ] as const
                  ).map((c) => {
                    const active = quickCategory === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[
                          styles.miniCatChip,
                          {
                            backgroundColor: active ? palette.blue : palette.card,
                            borderColor: active ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => setQuickCategory(c.id)}
                      >
                        <Text
                          style={{
                            color: active ? '#FFFFFF' : palette.text,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {t(c.en, c.hi)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.wrapRow}>
                  <TouchableOpacity
                    style={[
                      styles.miniCatChip,
                      {
                        backgroundColor: saveQuickToStock ? palette.greenTint : palette.card,
                        borderColor: saveQuickToStock ? palette.green : palette.border,
                      },
                    ]}
                    onPress={() => setSaveQuickToStock((prev) => !prev)}
                  >
                    <Text
                      style={{
                        color: saveQuickToStock ? palette.green : palette.muted,
                        fontSize: 11,
                        fontWeight: '800',
                      }}
                    >
                      {saveQuickToStock ? t('Stock: ON', 'स्टॉक: चालू') : t('Bill Only', 'सिर्फ बिल')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.quickAddSubmitBtn, { backgroundColor: palette.blue }]}
                    onPress={handleQuickAddItem}
                  >
                    <Plus size={14} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>{t('Add', 'जोड़ें')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          <View style={[styles.searchBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
            <Search size={15} color={palette.muted} />
            <TextInput
              style={[styles.searchInput, { color: palette.text }]}
              placeholder={t('Search item by name, brand or grade...', 'नाम, ब्रांड या क्वालिटी से सामान खोजें...')}
              placeholderTextColor={palette.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={15} color={palette.muted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.wrapRow}>
            {(
              [
                { id: 'all', en: 'All Items', hi: 'सभी सामान' },
                { id: 'wiring', en: 'Wiring', hi: 'वायरिंग' },
                { id: 'lighting', en: 'Lighting', hi: 'लाइटिंग' },
                { id: 'appliances', en: 'Appliances', hi: 'उपकरण' },
                { id: 'other', en: 'Other', hi: 'अन्य' },
              ] as const
            ).map((c) => {
              const active = billingCat === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.chipBtn,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setBillingCat(c.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {t(c.en, c.hi)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.productGrid}>
            {filteredCatalog.map((it: any) => {
              const inCart = cartLines.find((ln) => ln.product.id === it.id);
              const isSelected = it.id === selectedProdId;
              const isOutOfStock = it.currentStock <= 0;
              const thumbKey = String(it?.id || it?.name || '');
              const stColor = isOutOfStock
                ? palette.red
                : it.currentStock <= 5
                ? palette.orange
                : palette.green;

              return (
                <TouchableOpacity
                  key={it.id}
                  style={[
                    styles.gridProdCard,
                    {
                      backgroundColor: isSelected ? palette.blueTint : palette.cardSub,
                      borderColor: isSelected ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => handleSelectProduct(it)}
                >
                  <View style={styles.gridTopRow}>
                    <Image
                      source={{ uri: getProductPhotoSrc(it) }}
                      style={[styles.gridThumb, { borderColor: palette.border, borderWidth: 1 }]}
                      resizeMode="cover"
                      onError={() => markThumbBroken(thumbKey)}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.cardHeaderFlex}>
                        <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>
                          {it.brand}
                        </Text>
                        {isSelected && <CheckCircle2 size={14} color={palette.blue} />}
                      </View>
                      <Text numberOfLines={2} style={[styles.itemBold, { color: palette.text }]}>
                        {it.name}
                      </Text>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {it.warrantyMonths > 0 ? `${it.warrantyMonths}M Warranty` : 'No Warranty'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.gridBottomRow}>
                    <View style={{ gap: 1 }}>
                      <Text style={{ color: palette.blue, fontSize: 15, fontWeight: '800' }}>
                        ₹{(it.sellPricePaise || 0) / 100}
                      </Text>
                      <Text style={{ color: stColor, fontSize: 11, fontWeight: '800' }}>
                        {t('Stock:', 'स्टॉक:')} {it.currentStock} {it.unit}
                      </Text>
                    </View>

                    <TouchableOpacity
                      disabled={isOutOfStock}
                      style={[
                        styles.gridAddBtn,
                        { backgroundColor: isOutOfStock ? palette.muted : palette.blue },
                      ]}
                      onPress={() => addProductToCart(it, 1)}
                    >
                      <Plus size={13} color="#FFFFFF" />
                      <Text style={styles.gridAddBtnText}>
                        {inCart ? `${t('Add', 'जोड़ें')} (${inCart.qty})` : t('Add', 'जोड़ें')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={[styles.cartBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeaderFlex}>
            <View style={styles.inlineStatsRow}>
              <ShoppingBag size={17} color={palette.blue} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('2. Selected Cart', '2. चुना गया कार्ट')} ({activeBillLines.length})
              </Text>
            </View>

            <View style={styles.wrapRow}>
              {cartLines.length > 0 && (
                <TouchableOpacity
                  style={[styles.clearBtn, { borderColor: palette.border }]}
                  onPress={handleResetAll}
                >
                  <RotateCcw size={12} color={palette.muted} />
                  <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>
                    {t('Clear', 'खाली करें')}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.jumpBillingBtn,
                  { backgroundColor: palette.blueTint, borderColor: palette.blue },
                ]}
                onPress={scrollToFinalBilling}
              >
                <Text style={{ color: palette.blue, fontSize: 11, fontWeight: '800' }}>
                  {t('Proceed to Billing', 'बिलिंग पर जाएं')}
                </Text>
                <ArrowDownRight size={13} color={palette.blue} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.cartScrollArea}
            contentContainerStyle={{ gap: 10 }}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {activeBillLines.map((ln) => {
              const lineRateNum = getLineRateNum(ln);
              const lineWarNum = getLineWarrantyNum(ln);
              const baseItemRate = (ln.product?.sellPricePaise || 0) / 100;
              const isRateEdited = lineRateNum !== baseItemRate;
              const expLabel = getExpiryPreview(billDate, lineWarNum);
              const isCartItem = cartLines.length > 0;

              return (
                <View
                  key={ln.key}
                  style={[
                    styles.cartLineCard,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.cardHeaderFlex}>
                    <Text numberOfLines={1} style={[styles.itemBold, { color: palette.text, flex: 1 }]}>
                      {ln.product?.name}
                    </Text>
                    <Text style={{ color: palette.blue, fontSize: 14.5, fontWeight: '800' }}>
                      ₹{(ln.qty * lineRateNum).toLocaleString('en-IN')}
                    </Text>
                    {isCartItem && (
                      <TouchableOpacity onPress={() => handleRemoveLine(ln.key)}>
                        <Trash2 size={14} color={palette.red} />
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.lineControlsRow}>
                    <View style={styles.qtyStepper}>
                      <TouchableOpacity
                        style={[styles.stepBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
                        onPress={() =>
                          isCartItem
                            ? handleUpdateQty(ln.key, -1)
                            : addProductToCart(ln.product, 1)
                        }
                      >
                        <Minus size={12} color={palette.text} />
                      </TouchableOpacity>
                      <Text style={[styles.stepQtyText, { color: palette.text }]}>
                        {ln.qty}
                      </Text>
                      <TouchableOpacity
                        style={[styles.stepBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
                        onPress={() =>
                          isCartItem
                            ? handleUpdateQty(ln.key, 1)
                            : addProductToCart(ln.product, 1)
                        }
                      >
                        <Plus size={12} color={palette.text} />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.inlineFieldGroup}>
                      <Text style={[styles.miniFieldLbl, { color: palette.muted }]}>
                        {t('Rate ₹', 'रेट ₹')}
                      </Text>
                      <TextInput
                        style={[
                          styles.onPointInput,
                          {
                            backgroundColor: palette.card,
                            borderColor: isRateEdited ? palette.blue : palette.border,
                            color: palette.text,
                          },
                        ]}
                        keyboardType="numeric"
                        value={ln.rateInput}
                        onChangeText={(txt) => {
                          if (isCartItem) {
                            handleChangeLineRate(ln.key, txt);
                          } else {
                            setPreviewRateInput(txt.replace(/[^0-9.]/g, ''));
                          }
                        }}
                      />
                    </View>

                    <View style={styles.inlineFieldGroup}>
                      <Text style={[styles.miniFieldLbl, { color: palette.muted }]}>
                        {t('War (Mo)', 'वारंटी (महीने)')}
                      </Text>
                      <TextInput
                        style={[
                          styles.onPointInput,
                          {
                            width: 66,
                            backgroundColor: palette.card,
                            borderColor: palette.border,
                            color: palette.text,
                          },
                        ]}
                        keyboardType="numeric"
                        value={ln.warrantyInput}
                        onChangeText={(txt) => {
                          if (isCartItem) {
                            handleChangeLineWarranty(ln.key, txt);
                          } else {
                            setPreviewWarrantyInput(txt.replace(/[^0-9]/g, ''));
                          }
                        }}
                      />
                    </View>
                  </View>

                  <Text style={[styles.metaSmall, { color: palette.muted, fontSize: 11 }]}>
                    {lineWarNum > 0
                      ? `${t('Warranty:', 'वारंटी:')} ${lineWarNum} ${t('Months', 'महीने')} (${t('Exp:', 'समाप्त:')} ${expLabel})`
                      : t('No Warranty', 'बिना वारंटी')}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          <TouchableOpacity
            style={[styles.cartFooterProceedBtn, { backgroundColor: palette.blue }]}
            onPress={scrollToFinalBilling}
          >
            <Text style={styles.primaryBtnText}>
              {t('Continue to Billing', 'बिलिंग आगे बढ़ाएं')} • {formatINR(liveTotalPaise)}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View
        style={styles.sectionRow}
        onLayout={(e) => setBillingAnchorY(e.nativeEvent.layout.y)}
      >
        <View style={[styles.billingBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeaderFlex}>
            <Text style={[styles.checkoutSectionTitle, { color: palette.text }]}>
              {t('3. Customer & Final Billing', '3. ग्राहक व फाइनल बिलिंग')}
            </Text>

            <TouchableOpacity
              style={[
                styles.walkInChip,
                { backgroundColor: palette.blueTint, borderColor: palette.blue },
              ]}
              onPress={() => {
                setCustName('Walk-in Customer');
                setCustPhone('9999999999');
                setCustAddress('Local Counter');
              }}
            >
              <UserCheck size={13} color={palette.blue} />
              <Text style={{ color: palette.blue, fontSize: 11.5, fontWeight: '800' }}>
                {t('Walk-in Customer', 'सामान्य ग्राहक')}
              </Text>
            </TouchableOpacity>
          </View>

          {savedCustomers.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {savedCustomers.map((c: any) => (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.savedCustChip,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                  onPress={() => {
                    setCustName(c.name || '');
                    setCustPhone(c.phone || '');
                    setCustAddress(c.address || '');
                  }}
                >
                  <Text style={{ color: palette.text, fontSize: 11.5, fontWeight: '700' }}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <View style={styles.gridTwoInputs}>
            <View style={{ flex: 1, minWidth: 180, gap: 5 }}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>
                {t('Customer Name *', 'ग्राहक का नाम *')}
              </Text>
              <TextInput
                style={[styles.inputClean, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                placeholder={t('Customer full name', 'ग्राहक का पूरा नाम')}
                placeholderTextColor={palette.muted}
                value={custName}
                onChangeText={setCustName}
              />
            </View>

            <View style={{ flex: 1, minWidth: 180, gap: 5 }}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>
                {t('Phone / WhatsApp *', 'फ़ोन / व्हाट्सएप (10 अंक) *')}
              </Text>
              <TextInput
                style={[styles.inputClean, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                placeholder="10-digit number"
                placeholderTextColor={palette.muted}
                keyboardType="phone-pad"
                maxLength={10}
                value={custPhone}
                onChangeText={setCustPhone}
              />
            </View>
          </View>

          <View style={styles.gridTwoInputs}>
            <View style={{ flex: 1, minWidth: 180, gap: 5 }}>
              <Text style={[styles.fieldLabel, { color: palette.muted }]}>
                {t('Address (Optional)', 'पता (वैकल्पिक)')}
              </Text>
              <TextInput
                style={[styles.inputClean, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                placeholder={t('Village / Area / Mohalla', 'गाँव / मोहल्ला')}
                placeholderTextColor={palette.muted}
                value={custAddress}
                onChangeText={setCustAddress}
              />
            </View>

            <View style={{ width: 150, gap: 5 }}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>
                {t('Bill Date', 'बिल तारीख')}
              </Text>
              <TextInput
                style={[styles.inputClean, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                value={billDate}
                onChangeText={setBillDate}
              />
            </View>
          </View>

          <View style={styles.gridTwoInputs}>
            <View style={{ flex: 1, minWidth: 160, gap: 5 }}>
              <Text style={[styles.fieldLabel, { color: palette.muted }]}>
                {t('Payment Mode', 'भुगतान')}
              </Text>
              <View style={styles.wrapRow}>
                {(['UPI', 'Cash'] as PaymentMode[]).map((m) => {
                  const active = paymentMode === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.modeBtnClean,
                        {
                          backgroundColor: active ? palette.blue : palette.cardSub,
                          borderColor: active ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => setPaymentMode(m)}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : palette.text,
                          fontSize: 12.5,
                          fontWeight: '800',
                        }}
                      >
                        {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={{ flex: 1, minWidth: 140, gap: 5 }}>
              <Text style={[styles.fieldLabel, { color: palette.muted }]}>
                {t('Paid Amount ₹', 'जमा राशि ₹')}
              </Text>
              <TextInput
                style={[styles.inputClean, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                keyboardType="numeric"
                placeholder={String(Math.round(liveTotalRupees))}
                placeholderTextColor={palette.muted}
                value={paidInput}
                onChangeText={setPaidInput}
              />
            </View>
          </View>

          <View style={[styles.totalsBlock, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
            <View style={styles.summaryLineRow}>
              <Text style={[styles.metaSmall, { color: palette.muted }]}>
                {t('Base Subtotal', 'मूल राशि')}
              </Text>
              <Text style={[styles.summaryLineVal, { color: palette.text }]}>
                ₹{subtotalBaseRupees.toLocaleString('en-IN')}
              </Text>
            </View>

            <View style={styles.summaryLineRow}>
              <Text style={[styles.metaSmall, { color: palette.muted }]}>
                {t('Rate Diff', 'रेट अंतर')}
              </Text>
              <Text
                style={[
                  styles.summaryLineVal,
                  { color: rateDiff < 0 ? palette.green : palette.blue },
                ]}
              >
                {rateDiff === 0 ? '₹0' : `${rateDiff > 0 ? '+' : ''}₹${rateDiff}`}
              </Text>
            </View>

            <View style={styles.summaryLineRow}>
              <Text style={[styles.metaSmall, { color: palette.muted }]}>
                {t('Pending Due', 'बकाया')}
              </Text>
              <Text
                style={[
                  styles.summaryLineVal,
                  { color: dueRupees > 0 ? palette.red : palette.green },
                ]}
              >
                ₹{dueRupees.toLocaleString('en-IN')}
              </Text>
            </View>

            <View style={[styles.summaryTotalRow, { borderTopColor: palette.border }]}>
              <Text style={[styles.totalHeading, { color: palette.text }]}>
                {t('Total', 'कुल राशि')}
              </Text>
              <Text style={[styles.totalBigAmount, { color: palette.blue }]}>
                {formatINR(liveTotalPaise)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.confirmCheckoutBtn, { backgroundColor: palette.blue }]}
            onPress={handleConfirmSale}
          >
            <Text style={styles.confirmCheckoutText}>
              {t('Confirm Bill & Update Stock', 'बिल कन्फर्म करें व स्टॉक घटाएं')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.receiptColBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeaderFlex}>
            <View>
              <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>
                {t('INVOICE & RECEIPT', 'बिल व रसीद')}
              </Text>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {currentReceipt ? currentReceipt.billNo : `${shopName} • ${shopPhone}`}
              </Text>
            </View>

            {currentReceipt && currentReceipt.warrantyMonths > 0 && (
              <View
                style={[
                  styles.pill,
                  {
                    borderColor: receiptExpired ? palette.red : palette.green,
                    backgroundColor: palette.cardSub,
                  },
                ]}
              >
                <Text
                  style={{
                    color: receiptExpired ? palette.red : palette.green,
                    fontSize: 11,
                    fontWeight: '800',
                  }}
                >
                  {receiptStatusLabel}
                </Text>
              </View>
            )}
          </View>

          {recentBills.length > 0 && (
            <View style={{ gap: 5 }}>
              <Text style={[styles.metaSmall, { color: palette.muted }]}>
                {t('Recent Invoices:', 'हाल के बिल:')}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {recentBills.map((rb) => {
                  const sel = currentReceipt?.id === rb.id;
                  return (
                    <TouchableOpacity
                      key={rb.id}
                      style={[
                        styles.savedCustChip,
                        {
                          backgroundColor: sel ? palette.blueTint : palette.cardSub,
                          borderColor: sel ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => setSelectedBill(rb)}
                    >
                      <Text
                        style={{
                          color: sel ? palette.blue : palette.text,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {rb.billNo} • {rb.customerName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {currentReceipt && (
            <>
              <View style={[styles.receiptBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                <Text style={[styles.itemBold, { color: palette.text }]}>
                  {currentReceipt.customerName}
                  {currentReceipt.customerPhone ? ` • ${currentReceipt.customerPhone}` : ''}
                </Text>
                <Text style={[styles.metaSmall, { color: palette.muted }]}>
                  {currentReceipt.productName} × {currentReceipt.qty} ={' '}
                  <Text style={{ color: palette.blue, fontWeight: '800' }}>
                    {formatINR(currentReceipt.totalPaise)}
                  </Text>{' '}
                  ({currentReceipt.paymentMode})
                </Text>
              </View>

              <View style={styles.wrapRow}>
                <TouchableOpacity
                  style={[styles.outlineAction, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                  onPress={() => openReceiptPdfOrPrint(currentReceipt, receiptStatusLabel)}
                >
                  <FileText size={15} color={palette.text} />
                  <Text style={{ color: palette.text, fontSize: 12, fontWeight: '800' }}>
                    {t('PDF / Print', 'PDF / प्रिंट')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.waAction, { backgroundColor: palette.green }]}
                  onPress={() => sendReceiptToCustomerWhatsApp(currentReceipt, receiptStatusLabel)}
                >
                  <MessageCircle size={15} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {t('Send to WhatsApp', 'व्हाट्सएप भेजें')}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  sectionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    alignItems: 'flex-start',
  },
  catalogBox: {
    flex: 1.45,
    minWidth: 440,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  cartBox: {
    flex: 1,
    minWidth: 360,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  cartScrollArea: {
    maxHeight: 380,
  },
  cartFooterProceedBtn: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  billingBox: {
    flex: 1.25,
    minWidth: 400,
    padding: 22,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  receiptColBox: {
    flex: 1,
    minWidth: 350,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  cardHeaderFlex: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  inlineStatsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  checkoutSectionTitle: { fontSize: 16, fontWeight: '800' },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  jumpBillingBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  quickAddToggleBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  quickAddBox: { padding: 14, borderRadius: 14, borderWidth: 1.5, gap: 10 },
  miniCatChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  quickAddSubmitBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 9 },
  walkInChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9, borderWidth: 1 },
  savedCustChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  gridTwoInputs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' },
  chipBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontSize: 13.5, fontWeight: '600', height: '100%' },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridProdCard: { width: 225, flexGrow: 1, maxWidth: 270, padding: 12, borderRadius: 14, borderWidth: 1.5, gap: 10, justifyContent: 'space-between' },
  gridTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  gridThumb: { width: 50, height: 50, borderRadius: 10, backgroundColor: '#E2E8F0' },
  gridBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  gridAddBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  gridAddBtnText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  itemBold: { fontSize: 13.5, fontWeight: '700' },
  metaSmall: { fontSize: 11.5, fontWeight: '500' },
  cartLineCard: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 8 },
  lineControlsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  inlineFieldGroup: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  miniFieldLbl: { fontSize: 11, fontWeight: '700' },
  qtyStepper: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stepBtn: { width: 26, height: 26, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepQtyText: { fontSize: 13, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  onPointInput: { width: 78, height: 32, borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, fontSize: 12.5, fontWeight: '700' },
  totalsBlock: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 7 },
  summaryLineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLineVal: { fontSize: 13, fontWeight: '700' },
  summaryTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, marginTop: 2, borderTopWidth: 1 },
  totalHeading: { fontSize: 15, fontWeight: '800' },
  totalBigAmount: { fontSize: 21, fontWeight: '800' },
  confirmCheckoutBtn: { paddingVertical: 13, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  confirmCheckoutText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  fieldLabel: { fontSize: 12, fontWeight: '700' },
  inputClean: { height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 13, fontWeight: '600' },
  modeBtnClean: { paddingHorizontal: 14, height: 38, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  receiptBox: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  outlineAction: { flex: 1, minWidth: 115, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  waAction: { flex: 1.25, minWidth: 135, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});