import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  ScrollView,
  Platform,
  Modal,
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
  ShoppingBasket,
  ArrowRight,
  ArrowLeft,
  Check,
  CalendarDays,
  Smartphone,
  Banknote,
  AlertTriangle,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';
import {
  openReceiptPdfOrPrint,
  sendReceiptToCustomerWhatsApp,
} from '../../utils/receiptShare';
import {
  getAutoProductPhoto,
  ProductCategoryKey,
} from '../../utils/catalogImages';

type PaymentMode = 'UPI' | 'Cash';
type PaymentPlanType = 'full' | 'partial';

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

const formatIsoDate = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getTodayIso = (): string => formatIsoDate(new Date());

const getYesterdayIso = (): string => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatIsoDate(d);
};

const getExpiryPreview = (dateStr: string, months: number): string => {
  if (!months || months <= 0) return '';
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
}> = ({ palette, billPrefix, autoWhatsappPrompt }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const {
    items,
    customers,
    recordSaleAndBill,
    addNewProduct,
    isWarrantyExpired,
  } = invCtx || {};

  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [billingCat, setBillingCat] = useState<'all' | ProductCategoryKey>('all');
  const [selectedProdId, setSelectedProdId] = useState<string>(items?.[0]?.id || 'p1');
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  // Quick unlisted item drawer
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickRate, setQuickRate] = useState('');
  const [quickQty, setQuickQty] = useState('1');
  const [quickCategory, setQuickCategory] = useState<ProductCategoryKey>('other');
  const [quickWarranty, setQuickWarranty] = useState('0');
  const [saveQuickToStock, setSaveQuickToStock] = useState(true);

  // Cart & Checkout state
  const [cartLines, setCartLines] = useState<BillCartLine[]>([]);
  const [billDate, setBillDate] = useState<string>(getTodayIso());
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlanType>('full');
  const [custName, setCustName] = useState<string>('');
  const [custPhone, setCustPhone] = useState<string>('');
  const [custAddress, setCustAddress] = useState<string>('');
  const [partialPaidInput, setPartialPaidInput] = useState<string>('');
  const [formErrorMsg, setFormErrorMsg] = useState<string>('');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isSubmittingBill, setIsSubmittingBill] = useState(false);
  const [confirmedBill, setConfirmedBill] = useState<any>(null);

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const showNotice = (title: string, msg: string) => {
    setFormErrorMsg(msg);
    if (Platform.OS !== 'web') {
      Alert.alert(title, msg);
    }
  };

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

  const calendarDays = useMemo(() => {
    const parsed = Date.parse(billDate);
    const base = new Date(Number.isNaN(parsed) ? Date.now() : parsed);
    const year = base.getFullYear();
    const month = base.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const monthTitle = base.toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    });

    const cells: { day: number | null; iso: string }[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, iso: '' });
    }
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        day: d,
        iso: formatIsoDate(new Date(year, month, d)),
      });
    }
    return { monthTitle, cells };
  }, [billDate]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (items || []).filter((it: any) => {
      const catOk = billingCat === 'all' || it.category === billingCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        String(it.name || '').toLowerCase().includes(q) ||
        String(it.brand || '').toLowerCase().includes(q) ||
        String(it.quality || '').toLowerCase().includes(q) ||
        String(it.category || '').toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, billingCat]);

  const addProductToCart = (prod: any, qtyToAdd = 1) => {
    if (!prod || (prod.currentStock || 0) <= 0) return;
    const defaultRate = String((prod.sellPricePaise || 0) / 100);
    const defaultWarranty = String(prod.warrantyMonths || 0);
    const existing = cartLines.find((x) => x.product.id === prod.id);
    const totalDesiredQty = (existing ? existing.qty : 0) + qtyToAdd;

    if (prod.currentStock < totalDesiredQty) {
      showNotice(
        t('Stock Limit Reached', 'स्टॉक सीमा पूरी'),
        `${prod.name}: ${t('Only', 'केवल')} ${prod.currentStock} ${prod.unit} ${t('available in stock.', 'स्टॉक में उपलब्ध है।')}`
      );
      return;
    }

    setFormErrorMsg('');
    setSelectedProdId(prod.id);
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
    setPartialPaidInput('');
  };

  const handleUpdateQty = (lineKey: string, delta: number) => {
    setCartLines((prev) =>
      prev
        .map((ln) => {
          if (ln.key !== lineKey) return ln;
          const nextQty = ln.qty + delta;
          if (nextQty <= 0) return null;
          if (delta > 0 && (ln.product?.currentStock || 0) < nextQty) {
            showNotice(
              t('Stock Limit', 'स्टॉक सीमा'),
              `${ln.product?.name} ${t('has only', 'के पास केवल')} ${ln.product?.currentStock} ${ln.product?.unit} ${t('left.', 'बचे हैं।')}`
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

  const handleClearCart = () => {
    if (cartLines.length === 0) return;
    setCartLines([]);
    setPartialPaidInput('');
    setFormErrorMsg('');
  };

  const handleStartNewBill = () => {
    setCartLines([]);
    setCustName('');
    setCustPhone('');
    setCustAddress('');
    setPartialPaidInput('');
    setPaymentPlan('full');
    setFormErrorMsg('');
    setShowReviewModal(false);
    setConfirmedBill(null);
    setShowCalendarPicker(false);
    setIsSubmittingBill(false);
    setCurrentStep(1);
  };

  const handleQuickAddItem = () => {
    const cleanTitle = quickName.trim();
    const rate = Number(quickRate);
    const qty = Math.max(1, Number(quickQty) || 1);
    const war = Math.max(0, Number(quickWarranty) || 0);

    if (!cleanTitle || !Number.isFinite(rate) || rate <= 0) {
      showNotice(
        t('Missing Details', 'जानकारी अधूरी है'),
        t('Enter a valid item name and selling price.', 'सही सामान का नाम और बिक्री दर दर्ज करें।')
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
    setQuickWarranty('0');
    setPartialPaidInput('');
    setFormErrorMsg('');
    setShowQuickAdd(false);
  };

  const getLineRateNum = (ln: BillCartLine) => Math.max(0, Number(ln.rateInput) || 0);
  const getLineWarrantyNum = (ln: BillCartLine) =>
    Math.max(0, Number(ln.warrantyInput) || 0);

  const totalQtyCount = useMemo(
    () => cartLines.reduce((sum, ln) => sum + ln.qty, 0),
    [cartLines]
  );

  const baseSubtotalRupees = useMemo(
    () =>
      cartLines.reduce(
        (sum, ln) => sum + ln.qty * ((ln.product?.sellPricePaise || 0) / 100),
        0
      ),
    [cartLines]
  );

  const grandTotalRupees = useMemo(
    () => cartLines.reduce((sum, ln) => sum + ln.qty * getLineRateNum(ln), 0),
    [cartLines]
  );

  const grandTotalPaise = Math.round(grandTotalRupees * 100);

  // Full payment -> always grandTotalRupees; Partial payment -> editable from 0 to grandTotalRupees
  const paidRupees = useMemo(() => {
    if (paymentPlan === 'full') return grandTotalRupees;
    const parsed = Number(partialPaidInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return Math.min(grandTotalRupees, Math.round(parsed * 100) / 100);
  }, [paymentPlan, partialPaidInput, grandTotalRupees]);

  const remainingRupees = Math.max(
    0,
    Math.round((grandTotalRupees - paidRupees) * 100) / 100
  );
  const rateDiffRupees =
    Math.round((grandTotalRupees - baseSubtotalRupees) * 100) / 100;

  const handleSelectPaymentPlan = (nextPlan: PaymentPlanType) => {
    setFormErrorMsg('');
    setPaymentPlan(nextPlan);
    if (nextPlan === 'partial' && partialPaidInput === '') {
      setPartialPaidInput('');
    }
  };

  const handlePartialInputChange = (txt: string) => {
    const cleaned = txt.replace(/[^0-9.]/g, '');
    setFormErrorMsg('');
    if (!cleaned) {
      setPartialPaidInput('');
      return;
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed > grandTotalRupees) {
      setPartialPaidInput(String(Math.round(grandTotalRupees * 100) / 100));
      return;
    }
    setPartialPaidInput(cleaned);
  };

  const paymentStatusText =
    paymentPlan === 'full' || remainingRupees <= 0
      ? t('Full Payment', 'पूरा भुगतान')
      : paidRupees > 0
      ? t('Partial Payment', 'आंशिक भुगतान')
      : t('Partial Payment (₹0 Paid)', 'आंशिक भुगतान (₹0 जमा)');

  const handleProceedToStep2 = () => {
    if (cartLines.length === 0) {
      showNotice(
        t('Cart is Empty', 'कार्ट खाली है'),
        t('Add at least one product to continue to billing.', 'बिलिंग पर जाने के लिए कम से कम एक सामान जोड़ें।')
      );
      return;
    }
    setFormErrorMsg('');
    setConfirmedBill(null);
    setCurrentStep(2);
  };

  const handleOpenBillReview = () => {
    if (isSubmittingBill || cartLines.length === 0) return;

    const cleanName = custName.trim();
    const cleanPhone = custPhone.replace(/\D/g, '');

    if (!cleanName || cleanPhone.length < 10) {
      showNotice(
        t('Customer Details Required', 'ग्राहक विवरण ज़रूरी है'),
        t(
          'Please enter Customer Name and a valid 10-digit Phone / WhatsApp number.',
          'कृपया ग्राहक का नाम और सही 10-अंकों का फ़ोन / व्हाट्सएप नंबर दर्ज करें।'
        )
      );
      return;
    }

    if (paymentPlan === 'partial') {
      const val = Number(partialPaidInput);
      if (
        partialPaidInput !== '' &&
        (!Number.isFinite(val) || val < 0 || val > grandTotalRupees)
      ) {
        showNotice(
          t('Invalid Partial Amount', 'गलत आंशिक राशि'),
          t(
            `Enter a partial amount between ₹0 and ₹${grandTotalRupees.toLocaleString('en-IN')}.`,
            `₹0 से ₹${grandTotalRupees.toLocaleString('en-IN')} के बीच आंशिक राशि दर्ज करें।`
          )
        );
        return;
      }
    }

    setFormErrorMsg('');
    setShowReviewModal(true);
  };

  const handleExecuteConfirmedBill = () => {
    if (isSubmittingBill || cartLines.length === 0) return;

    const cleanName = custName.trim();
    const cleanPhone = custPhone.replace(/\D/g, '');
    const cleanAddress = custAddress.trim();
    const planLabel = paymentPlan === 'partial' ? 'Partial' : 'Full';

    setIsSubmittingBill(true);

    try {
      let lastCreatedBill: any = null;
      let remainingPaid = paidRupees;
      const combinedNames = cartLines
        .map((x) => x.product?.name)
        .filter(Boolean)
        .join(', ');

      for (let i = 0; i < cartLines.length; i++) {
        const ln = cartLines[i];
        const lineRate = getLineRateNum(ln);
        const lineWar = getLineWarrantyNum(ln);
        const lineTotal = ln.qty * lineRate;
        const linePaid =
          paymentPlan === 'full'
            ? lineTotal
            : Math.min(lineTotal, Math.max(0, remainingPaid));
        remainingPaid = Math.max(0, remainingPaid - linePaid);

        const res =
          typeof recordSaleAndBill === 'function'
            ? recordSaleAndBill({
                productId: ln.product.id,
                qty: ln.qty,
                sellRateRupees: lineRate,
                paidRupees: linePaid,
                paymentType: paymentPlan === 'partial' && linePaid < lineTotal ? 'Partial' : planLabel,
                paymentMode,
                billDateInput: billDate,
                customerName: cleanName,
                customerPhone: cleanPhone,
                customerAddress: cleanAddress,
                warrantyMonths: lineWar,
              })
            : { ok: true, bill: null };

        if (res && res.ok === false) {
          setShowReviewModal(false);
          showNotice(
            t('Billing Error', 'बिलिंग त्रुटि'),
            res.message || t('Could not save bill.', 'बिल सेव नहीं हो सका।')
          );
          setIsSubmittingBill(false);
          return;
        }

        if (res && res.bill) {
          const formattedNo = `${(billPrefix || 'BILL').trim()}-${String(
            res.bill.billNo || Date.now().toString().slice(-5)
          ).replace(/^[A-Z]+-/, '')}`;
          lastCreatedBill = {
            ...res.bill,
            billNo: formattedNo,
            customerName: cleanName,
            customerPhone: cleanPhone,
            customerAddress: cleanAddress,
            paidPaise: Math.round(linePaid * 100),
            paymentType: paymentPlan === 'partial' && linePaid < lineTotal ? 'Partial' : 'Full',
          };
        }
      }

      const finalBillObj = lastCreatedBill || {
        id: `bill-${Date.now()}`,
        billNo: `${(billPrefix || 'BILL').trim()}-${Date.now().toString().slice(-5)}`,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerAddress: cleanAddress,
        productName: combinedNames || 'Counter Items',
        qty: totalQtyCount,
        totalPaise: grandTotalPaise,
        paidPaise: Math.round(paidRupees * 100),
        paymentMode,
        paymentType: paymentPlan === 'partial' ? 'Partial' : 'Full',
        billDate,
        warrantyMonths: Math.max(0, ...cartLines.map(getLineWarrantyNum)),
      };

      setShowReviewModal(false);
      setConfirmedBill(finalBillObj);
      setShowCalendarPicker(false);

      if (autoWhatsappPrompt && finalBillObj.customerPhone) {
        const stLabel =
          finalBillObj.warrantyMonths > 0 && typeof isWarrantyExpired === 'function'
            ? isWarrantyExpired(finalBillObj)
              ? t('Warranty Completed', 'वारंटी समाप्त')
              : t('Warranty Active', 'वारंटी चालू')
            : t('No Warranty', 'बिना वारंटी');
        sendReceiptToCustomerWhatsApp(finalBillObj as any, stLabel);
      }
    } catch (err: any) {
      setShowReviewModal(false);
      showNotice(
        t('Error', 'त्रुटि'),
        err?.message || t('Something went wrong while billing.', 'बिल बनाते समय समस्या आई।')
      );
    } finally {
      setIsSubmittingBill(false);
    }
  };

  const savedCustomers: any[] = Array.isArray(customers) ? customers.slice(0, 6) : [];
  const confirmedStatusLabel =
    confirmedBill && confirmedBill.warrantyMonths > 0 && typeof isWarrantyExpired === 'function'
      ? isWarrantyExpired(confirmedBill)
        ? t('Warranty Completed', 'वारंटी समाप्त')
        : t('Warranty Active', 'वारंटी चालू')
      : t('No Warranty', 'बिना वारंटी');

  return (
    <View style={styles.rootStack}>
      {/* Horizontal Two-Step Progress Indicator */}
      <View
        style={[
          styles.stepperBar,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.stepItem,
            currentStep === 1 && {
              borderBottomColor: palette.blue,
              borderBottomWidth: 2.5,
            },
          ]}
          onPress={() => {
            setConfirmedBill(null);
            setShowReviewModal(false);
            setCurrentStep(1);
          }}
        >
          <View
            style={[
              styles.stepCircle,
              {
                backgroundColor:
                  currentStep > 1
                    ? palette.green
                    : currentStep === 1
                    ? palette.blue
                    : palette.cardSub,
                borderColor:
                  currentStep > 1
                    ? palette.green
                    : currentStep === 1
                    ? palette.blue
                    : palette.border,
              },
            ]}
          >
            {currentStep > 1 ? (
              <Check size={14} color="#FFFFFF" />
            ) : (
              <Text
                style={{
                  color: currentStep === 1 ? '#FFFFFF' : palette.muted,
                  fontSize: 13,
                  fontWeight: '700',
                }}
              >
                1
              </Text>
            )}
          </View>

          <View style={{ gap: 1 }}>
            <Text
              style={[
                styles.stepLabelText,
                {
                  color:
                    currentStep === 1
                      ? palette.blue
                      : currentStep > 1
                      ? palette.green
                      : palette.text,
                },
              ]}
            >
              {t('Step 1: Select Products & Cart', 'स्टेप 1: सामान चुनें व कार्ट')}
            </Text>
            <Text style={[styles.captionText, { color: palette.muted }]}>
              {cartLines.length} {t('selected', 'चुने हुए')} • {totalQtyCount} {t('qty', 'मात्रा')}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.stepConnector, { backgroundColor: palette.border }]} />

        <TouchableOpacity
          style={[
            styles.stepItem,
            currentStep === 2 && {
              borderBottomColor: palette.blue,
              borderBottomWidth: 2.5,
            },
          ]}
          onPress={handleProceedToStep2}
        >
          <View
            style={[
              styles.stepCircle,
              {
                backgroundColor: currentStep === 2 ? palette.blue : palette.cardSub,
                borderColor: currentStep === 2 ? palette.blue : palette.border,
              },
            ]}
          >
            <Text
              style={{
                color: currentStep === 2 ? '#FFFFFF' : palette.muted,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              2
            </Text>
          </View>

          <View style={{ gap: 1 }}>
            <Text
              style={[
                styles.stepLabelText,
                { color: currentStep === 2 ? palette.blue : palette.muted },
              ]}
            >
              {t('Step 2: Rate, Warranty & Billing', 'स्टेप 2: रेट, वारंटी व बिलिंग')}
            </Text>
            <Text style={[styles.captionText, { color: palette.muted }]}>
              {formatINR(grandTotalPaise)} {t('Total', 'कुल')}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* ================= SCREEN ONE: SELECT PRODUCTS & CART (65% / 35%) ================= */}
      {currentStep === 1 && (
        <View style={styles.stepOneColumns}>
          {/* Left (~65%): Product Catalog */}
          <View
            style={[
              styles.catalogColumn,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                {t('Products Catalog', 'सामान सूची')} ({filteredCatalog.length})
              </Text>

              <TouchableOpacity
                style={[
                  styles.quickItemBtn,
                  {
                    backgroundColor: showQuickAdd ? palette.blue : palette.blueTint,
                    borderColor: palette.blue,
                  },
                ]}
                onPress={() => setShowQuickAdd((prev) => !prev)}
              >
                <PackagePlus
                  size={15}
                  color={showQuickAdd ? '#FFFFFF' : palette.blue}
                />
                <Text
                  style={{
                    color: showQuickAdd ? '#FFFFFF' : palette.blue,
                    fontSize: 13,
                    fontWeight: '600',
                  }}
                >
                  {t('Quick Item (Unlisted)', 'क्विक आइटम')}
                </Text>
              </TouchableOpacity>
            </View>

            {showQuickAdd && (
              <View
                style={[
                  styles.quickDrawer,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.bodyBold, { color: palette.text }]}>
                    {t('Add Unlisted Counter Item', 'बिना स्टॉक का सामान जोड़ें')}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowQuickAdd(false)}
                    accessibilityLabel={t('Close quick item', 'बंद करें')}
                  >
                    <X size={16} color={palette.muted} />
                  </TouchableOpacity>
                </View>

                <View style={styles.wrapGap12}>
                  <TextInput
                    style={[
                      styles.inputBase,
                      {
                        flex: 1.6,
                        minWidth: 180,
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Product name', 'सामान का नाम')}
                    placeholderTextColor={palette.muted}
                    value={quickName}
                    onChangeText={setQuickName}
                  />
                  <TextInput
                    style={[
                      styles.inputBase,
                      {
                        width: 110,
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Rate ₹', 'रेट ₹')}
                    placeholderTextColor={palette.muted}
                    keyboardType="numeric"
                    value={quickRate}
                    onChangeText={setQuickRate}
                  />
                  <TextInput
                    style={[
                      styles.inputBase,
                      {
                        width: 84,
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Qty', 'मात्रा')}
                    placeholderTextColor={palette.muted}
                    keyboardType="numeric"
                    value={quickQty}
                    onChangeText={setQuickQty}
                  />
                  <TextInput
                    style={[
                      styles.inputBase,
                      {
                        width: 112,
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Warranty (Mo)', 'वारंटी (माह)')}
                    placeholderTextColor={palette.muted}
                    keyboardType="numeric"
                    value={quickWarranty}
                    onChangeText={setQuickWarranty}
                  />
                </View>

                <View style={styles.rowBetween}>
                  <View style={styles.wrapGap8}>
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
                            styles.filterPill,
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
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            {t(c.en, c.hi)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.wrapGap8}>
                    <TouchableOpacity
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: saveQuickToStock
                            ? palette.greenTint
                            : palette.card,
                          borderColor: saveQuickToStock
                            ? palette.green
                            : palette.border,
                        },
                      ]}
                      onPress={() => setSaveQuickToStock((prev) => !prev)}
                    >
                      <Text
                        style={{
                          color: saveQuickToStock ? palette.green : palette.muted,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {saveQuickToStock
                          ? t('Save Stock', 'स्टॉक में सेव')
                          : t('Bill Only', 'सिर्फ बिल')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionBtnCompact,
                        { backgroundColor: palette.blue },
                      ]}
                      onPress={handleQuickAddItem}
                    >
                      <Plus size={15} color="#FFFFFF" />
                      <Text style={styles.whiteBtnLabel}>
                        {t('Add Item', 'जोड़ें')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* Search Input */}
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Search size={16} color={palette.muted} />
              <TextInput
                style={[styles.searchField, { color: palette.text }]}
                placeholder={t(
                  'Search products by name, brand or type...',
                  'नाम, ब्रांड या टाइप से सामान खोजें...'
                )}
                placeholderTextColor={palette.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  accessibilityLabel={t('Clear search', 'खोज साफ करें')}
                >
                  <X size={15} color={palette.muted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Compact Category Filter Pills */}
            <View style={styles.wrapGap8}>
              {(
                [
                  { id: 'all', en: 'All', hi: 'सभी' },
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
                      styles.filterPill,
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
                        fontSize: 12.5,
                        fontWeight: '600',
                      }}
                    >
                      {t(c.en, c.hi)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Compact Product Cards Grid */}
            <View style={styles.catalogGrid}>
              {filteredCatalog.map((it: any) => {
                const inCart = cartLines.find((ln) => ln.product.id === it.id);
                const isSelected = it.id === selectedProdId;
                const stockQty = Number(it.currentStock || 0);
                const isOutOfStock = stockQty <= 0;
                const isLowStock = !isOutOfStock && stockQty <= 5;
                const thumbKey = String(it?.id || it?.name || '');

                const stockColor = isOutOfStock
                  ? palette.red
                  : isLowStock
                  ? palette.orange
                  : palette.green;
                const stockText = isOutOfStock
                  ? t('Out of Stock', 'स्टॉक खत्म')
                  : isLowStock
                  ? `${t('Low Stock', 'कम स्टॉक')} (${stockQty} ${it.unit})`
                  : `${t('In Stock', 'उपलब्ध')} (${stockQty} ${it.unit})`;

                return (
                  <TouchableOpacity
                    key={it.id}
                    style={[
                      styles.productCard,
                      {
                        backgroundColor: isSelected ? palette.blueTint : palette.cardSub,
                        borderColor: isSelected ? palette.blue : palette.border,
                      },
                    ]}
                    onPress={() => setSelectedProdId(it.id)}
                  >
                    <View style={styles.productCardTop}>
                      <Image
                        source={{ uri: getProductPhotoSrc(it) }}
                        style={[styles.productThumb, { borderColor: palette.border }]}
                        resizeMode="cover"
                        onError={() => markThumbBroken(thumbKey)}
                      />

                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.rowBetween}>
                          <Text
                            numberOfLines={1}
                            style={[styles.captionText, { color: palette.muted }]}
                          >
                            {it.brand || it.category}
                          </Text>
                          {isSelected && (
                            <CheckCircle2 size={14} color={palette.blue} />
                          )}
                        </View>

                        <Text
                          numberOfLines={2}
                          style={[styles.bodyBold, { color: palette.text }]}
                        >
                          {it.name}
                        </Text>

                        <Text style={[styles.captionText, { color: palette.muted }]}>
                          {(it.warrantyMonths || 0) > 0
                            ? `${it.warrantyMonths}M ${t('Warranty', 'वारंटी')}`
                            : t('No Warranty', 'बिना वारंटी')}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.productCardBottom}>
                      <View style={{ gap: 2 }}>
                        <Text
                          style={{
                            color: palette.blue,
                            fontSize: 16,
                            fontWeight: '700',
                          }}
                        >
                          ₹{((it.sellPricePaise || 0) / 100).toLocaleString('en-IN')}
                        </Text>
                        <Text
                          style={{
                            color: stockColor,
                            fontSize: 11.5,
                            fontWeight: '600',
                          }}
                        >
                          {stockText}
                        </Text>
                      </View>

                      <TouchableOpacity
                        disabled={isOutOfStock}
                        style={[
                          styles.addCartBtn,
                          {
                            backgroundColor: isOutOfStock
                              ? palette.border
                              : palette.blue,
                          },
                        ]}
                        onPress={() => addProductToCart(it, 1)}
                      >
                        <Plus
                          size={14}
                          color={isOutOfStock ? palette.muted : '#FFFFFF'}
                        />
                        <Text
                          style={{
                            color: isOutOfStock ? palette.muted : '#FFFFFF',
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {inCart
                            ? `${t('Add', 'जोड़ें')} (${inCart.qty})`
                            : t('Add to Cart', 'कार्ट में डालें')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Right (~35%): Cart Queue */}
          <View
            style={[
              styles.cartColumn,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.inlineGap8}>
                <ShoppingBasket size={18} color={palette.blue} />
                <Text style={[styles.sectionTitle, { color: palette.text }]}>
                  {t('Cart Queue', 'कार्ट क्यू')} ({cartLines.length})
                </Text>
              </View>

              {cartLines.length > 0 && (
                <TouchableOpacity
                  style={[styles.clearCartBtn, { borderColor: palette.border }]}
                  onPress={handleClearCart}
                  accessibilityLabel={t('Clear cart', 'कार्ट खाली करें')}
                >
                  <RotateCcw size={13} color={palette.muted} />
                  <Text style={[styles.captionText, { color: palette.muted, fontWeight: '600' }]}>
                    {t('Clear Cart', 'खाली करें')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {cartLines.length === 0 ? (
              <View
                style={[
                  styles.emptyCartState,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <ShoppingBasket size={32} color={palette.muted} />
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {t('Your cart is empty', 'कार्ट खाली है')}
                </Text>
                <Text style={[styles.captionText, { color: palette.muted, textAlign: 'center' }]}>
                  {t(
                    'Select items from the catalog to start a customer bill.',
                    'ग्राहक का बिल बनाने के लिए Catalog से सामान जोड़ें।'
                  )}
                </Text>
              </View>
            ) : (
              <ScrollView
                style={styles.cartItemsScroll}
                contentContainerStyle={{ gap: 10 }}
                showsVerticalScrollIndicator={false}
              >
                {cartLines.map((ln) => {
                  const lineRate = getLineRateNum(ln);
                  return (
                    <View
                      key={ln.key}
                      style={[
                        styles.cartLineItem,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          numberOfLines={1}
                          style={[styles.bodyBold, { color: palette.text }]}
                        >
                          {ln.product?.name}
                        </Text>
                        <Text style={[styles.captionText, { color: palette.muted }]}>
                          ₹{lineRate.toLocaleString('en-IN')} × {ln.qty}
                        </Text>
                      </View>

                      <View style={styles.qtyRowCompact}>
                        <TouchableOpacity
                          style={[
                            styles.qtyStepBtn,
                            { backgroundColor: palette.card, borderColor: palette.border },
                          ]}
                          onPress={() => handleUpdateQty(ln.key, -1)}
                          accessibilityLabel={t('Decrease quantity', 'मात्रा घटाएं')}
                        >
                          <Minus size={12} color={palette.text} />
                        </TouchableOpacity>
                        <Text style={[styles.qtyValueText, { color: palette.text }]}>
                          {ln.qty}
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.qtyStepBtn,
                            { backgroundColor: palette.card, borderColor: palette.border },
                          ]}
                          onPress={() => handleUpdateQty(ln.key, 1)}
                          accessibilityLabel={t('Increase quantity', 'मात्रा बढ़ाएं')}
                        >
                          <Plus size={12} color={palette.text} />
                        </TouchableOpacity>
                      </View>

                      <Text
                        style={{
                          color: palette.blue,
                          fontSize: 14,
                          fontWeight: '700',
                          minWidth: 54,
                          textAlign: 'right',
                        }}
                      >
                        ₹{(ln.qty * lineRate).toLocaleString('en-IN')}
                      </Text>

                      <TouchableOpacity
                        onPress={() => handleRemoveLine(ln.key)}
                        accessibilityLabel={t('Remove item', 'सामान हटाएं')}
                      >
                        <Trash2 size={15} color={palette.red} />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
            )}

            <View style={[styles.cartSummaryFooter, { borderTopColor: palette.border }]}>
              <View style={styles.summaryRow}>
                <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                  {t('Total Quantity', 'कुल मात्रा')}
                </Text>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {totalQtyCount}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {t('Subtotal', 'सबटोटल')}
                </Text>
                <Text
                  style={{
                    color: palette.blue,
                    fontSize: 22,
                    fontWeight: '700',
                  }}
                >
                  {formatINR(grandTotalPaise)}
                </Text>
              </View>

              <TouchableOpacity
                disabled={cartLines.length === 0}
                style={[
                  styles.primaryBtnFull,
                  {
                    backgroundColor:
                      cartLines.length > 0 ? palette.blue : palette.border,
                  },
                ]}
                onPress={handleProceedToStep2}
              >
                <Text
                  style={{
                    color: cartLines.length > 0 ? '#FFFFFF' : palette.muted,
                    fontSize: 14,
                    fontWeight: '600',
                  }}
                >
                  {t('Proceed to Billing', 'बिलिंग पर जाएं')}
                </Text>
                <ArrowRight
                  size={16}
                  color={cartLines.length > 0 ? '#FFFFFF' : palette.muted}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* ================= SCREEN TWO: CUSTOMER + FULL/PARTIAL PAYMENT + SUMMARY (60% / 40%) ================= */}
      {currentStep === 2 && (
        <View style={styles.stepTwoColumns}>
          {/* Left (~60%): Customer Details, Full/Partial Payment & Attached Bill Summary */}
          <View
            style={[
              styles.customerColumn,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.inlineGap10}>
                <TouchableOpacity
                  style={[
                    styles.backActionBtn,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                  onPress={() => setCurrentStep(1)}
                >
                  <ArrowLeft size={15} color={palette.text} />
                  <Text style={{ color: palette.text, fontSize: 13, fontWeight: '600' }}>
                    {t('Back', 'वापस')}
                  </Text>
                </TouchableOpacity>

                <Text style={[styles.sectionTitle, { color: palette.text }]}>
                  {t('Customer & Payment Details', 'ग्राहक व भुगतान विवरण')}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.walkInBtn,
                  { backgroundColor: palette.blueTint, borderColor: palette.blue },
                ]}
                onPress={() => {
                  setFormErrorMsg('');
                  setCustName('Walk-in Customer');
                  setCustPhone('9999999999');
                  setCustAddress('Local Counter');
                }}
              >
                <UserCheck size={14} color={palette.blue} />
                <Text style={{ color: palette.blue, fontSize: 12.5, fontWeight: '600' }}>
                  {t('Walk-in Customer', 'सामान्य ग्राहक')}
                </Text>
              </TouchableOpacity>
            </View>

            {savedCustomers.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {savedCustomers.map((c: any) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.filterPill,
                      { backgroundColor: palette.cardSub, borderColor: palette.border },
                    ]}
                    onPress={() => {
                      setFormErrorMsg('');
                      setCustName(c.name || '');
                      setCustPhone(c.phone || '');
                      setCustAddress(c.address || '');
                    }}
                  >
                    <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <View style={styles.formStack}>
              <View style={styles.twoColFields}>
                <View style={{ flex: 1, minWidth: 210, gap: 6 }}>
                  <Text style={[styles.secondaryLabel, { color: palette.text, fontWeight: '600' }]}>
                    {t('Customer Name *', 'ग्राहक का नाम *')}
                  </Text>
                  <TextInput
                    style={[
                      styles.inputBase,
                      { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text },
                    ]}
                    placeholder={t('Full name', 'पूरा नाम')}
                    placeholderTextColor={palette.muted}
                    value={custName}
                    onChangeText={(txt) => {
                      setFormErrorMsg('');
                      setCustName(txt);
                    }}
                  />
                </View>

                <View style={{ flex: 1, minWidth: 210, gap: 6 }}>
                  <Text style={[styles.secondaryLabel, { color: palette.text, fontWeight: '600' }]}>
                    {t('Phone / WhatsApp *', 'फ़ोन / व्हाट्सएप *')}
                  </Text>
                  <TextInput
                    style={[
                      styles.inputBase,
                      { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text },
                    ]}
                    placeholder="10-digit number"
                    placeholderTextColor={palette.muted}
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={custPhone}
                    onChangeText={(txt) => {
                      setFormErrorMsg('');
                      setCustPhone(txt);
                    }}
                  />
                </View>
              </View>

              <View style={styles.twoColFields}>
                <View style={{ flex: 1, minWidth: 210, gap: 6 }}>
                  <Text style={[styles.secondaryLabel, { color: palette.text, fontWeight: '600' }]}>
                    {t('Bill Date', 'बिल तारीख')}
                  </Text>
                  <View style={styles.rowGap8}>
                    <TextInput
                      style={[
                        styles.inputBase,
                        { flex: 1, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text },
                      ]}
                      value={billDate}
                      onChangeText={setBillDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={palette.muted}
                    />
                    <TouchableOpacity
                      style={[
                        styles.calendarBtn,
                        {
                          backgroundColor: showCalendarPicker ? palette.blue : palette.cardSub,
                          borderColor: showCalendarPicker ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => setShowCalendarPicker((prev) => !prev)}
                      accessibilityLabel={t('Select bill date', 'बिल तारीख चुनें')}
                    >
                      <CalendarDays
                        size={17}
                        color={showCalendarPicker ? '#FFFFFF' : palette.blue}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={{ flex: 1, minWidth: 210, gap: 6 }}>
                  <Text style={[styles.secondaryLabel, { color: palette.muted, fontWeight: '600' }]}>
                    {t('Address (Optional)', 'पता (वैकल्पिक)')}
                  </Text>
                  <TextInput
                    style={[
                      styles.inputBase,
                      { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text },
                    ]}
                    placeholder={t('Village / Area / Mohalla', 'गाँव / क्षेत्र / मोहल्ला')}
                    placeholderTextColor={palette.muted}
                    value={custAddress}
                    onChangeText={setCustAddress}
                  />
                </View>
              </View>

              {showCalendarPicker && (
                <View
                  style={[
                    styles.calendarBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.bodyBold, { color: palette.text }]}>
                      {calendarDays.monthTitle}
                    </Text>
                    <View style={styles.wrapGap8}>
                      <TouchableOpacity
                        style={[
                          styles.filterPill,
                          { backgroundColor: palette.card, borderColor: palette.border },
                        ]}
                        onPress={() => {
                          setBillDate(getYesterdayIso());
                          setShowCalendarPicker(false);
                        }}
                      >
                        <Text style={{ color: palette.text, fontSize: 11.5, fontWeight: '600' }}>
                          {t('Yesterday', 'कल')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.filterPill,
                          { backgroundColor: palette.blueTint, borderColor: palette.blue },
                        ]}
                        onPress={() => {
                          setBillDate(getTodayIso());
                          setShowCalendarPicker(false);
                        }}
                      >
                        <Text style={{ color: palette.blue, fontSize: 11.5, fontWeight: '600' }}>
                          {t('Today', 'आज')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setShowCalendarPicker(false)}>
                        <X size={15} color={palette.muted} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {Platform.OS === 'web' && (
                    <View>
                      {/* @ts-ignore */}
                      <input
                        type="date"
                        value={billDate}
                        onChange={(e: any) => {
                          if (e?.target?.value) {
                            setBillDate(e.target.value);
                            setShowCalendarPicker(false);
                          }
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 10,
                          border: '1px solid #CBD5E1',
                          fontSize: 13,
                          fontWeight: 600,
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      />
                    </View>
                  )}

                  <View style={styles.weekRow}>
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wk, idx) => (
                      <Text key={idx} style={[styles.weekCell, { color: palette.muted }]}>
                        {wk}
                      </Text>
                    ))}
                  </View>

                  <View style={styles.daysMatrix}>
                    {calendarDays.cells.map((cell, idx) => {
                      if (!cell.day) {
                        return <View key={`blank-${idx}`} style={styles.dayBlank} />;
                      }
                      const activeDay = cell.iso === billDate;
                      return (
                        <TouchableOpacity
                          key={cell.iso}
                          style={[
                            styles.dayBtn,
                            {
                              backgroundColor: activeDay ? palette.blue : palette.card,
                              borderColor: activeDay ? palette.blue : palette.border,
                            },
                          ]}
                          onPress={() => {
                            setBillDate(cell.iso);
                            setShowCalendarPicker(false);
                          }}
                        >
                          <Text
                            style={{
                              color: activeDay ? '#FFFFFF' : palette.text,
                              fontSize: 12,
                              fontWeight: activeDay ? '700' : '500',
                            }}
                          >
                            {cell.day}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Full Payment (Default) vs Partial Payment (Editable) */}
              <View style={{ gap: 6 }}>
                <Text style={[styles.secondaryLabel, { color: palette.text, fontWeight: '600' }]}>
                  {t('Payment Option', 'भुगतान विकल्प')}
                </Text>
                <View
                  style={[
                    styles.segmentedWrap,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor:
                          paymentPlan === 'full' ? palette.blue : 'transparent',
                      },
                    ]}
                    onPress={() => handleSelectPaymentPlan('full')}
                  >
                    <Text
                      style={{
                        color: paymentPlan === 'full' ? '#FFFFFF' : palette.text,
                        fontSize: 13,
                        fontWeight: '700',
                      }}
                    >
                      {t('Full Payment', 'पूरा भुगतान')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor:
                          paymentPlan === 'partial' ? palette.orange : 'transparent',
                      },
                    ]}
                    onPress={() => handleSelectPaymentPlan('partial')}
                  >
                    <Text
                      style={{
                        color: paymentPlan === 'partial' ? '#FFFFFF' : palette.text,
                        fontSize: 13,
                        fontWeight: '700',
                      }}
                    >
                      {t('Partial Payment', 'आंशिक भुगतान')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Payment Mode Segmented Buttons + Paid Amount (Locked in Full, Editable in Partial) */}
              <View style={styles.twoColFields}>
                <View style={{ flex: 1, minWidth: 210, gap: 6 }}>
                  <Text style={[styles.secondaryLabel, { color: palette.text, fontWeight: '600' }]}>
                    {t('Payment Mode', 'भुगतान माध्यम')}
                  </Text>
                  <View
                    style={[
                      styles.segmentedWrap,
                      { backgroundColor: palette.cardSub, borderColor: palette.border },
                    ]}
                  >
                    {(
                      [
                        { id: 'UPI', label: 'UPI', Icon: Smartphone },
                        { id: 'Cash', label: t('Cash', 'कैश'), Icon: Banknote },
                      ] as const
                    ).map((m) => {
                      const active = paymentMode === m.id;
                      const ModeIcon = m.Icon;
                      return (
                        <TouchableOpacity
                          key={m.id}
                          style={[
                            styles.segmentBtn,
                            {
                              backgroundColor: active ? palette.blue : 'transparent',
                            },
                          ]}
                          onPress={() => setPaymentMode(m.id)}
                        >
                          <ModeIcon
                            size={15}
                            color={active ? '#FFFFFF' : palette.muted}
                          />
                          <Text
                            style={{
                              color: active ? '#FFFFFF' : palette.text,
                              fontSize: 13,
                              fontWeight: '600',
                            }}
                          >
                            {m.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={{ flex: 1, minWidth: 210, gap: 6 }}>
                  <Text style={[styles.secondaryLabel, { color: palette.text, fontWeight: '600' }]}>
                    {paymentPlan === 'full'
                      ? t('Paid Amount (Full)', 'जमा राशि (पूरा)')
                      : t('Partial Paid Amount (₹)', 'आंशिक जमा राशि (₹)')}
                  </Text>

                  {paymentPlan === 'full' ? (
                    <View
                      style={[
                        styles.inputBase,
                        styles.lockedAmountBox,
                        {
                          backgroundColor: palette.greenTint,
                          borderColor: palette.green,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: palette.green,
                          fontSize: 14.5,
                          fontWeight: '700',
                        }}
                      >
                        ₹{grandTotalRupees.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  ) : (
                    <TextInput
                      style={[
                        styles.inputBase,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.orange,
                          color: palette.text,
                          fontWeight: '700',
                        },
                      ]}
                      editable
                      keyboardType="numeric"
                      placeholder={`Enter ₹ (0 – ${Math.round(grandTotalRupees)})`}
                      placeholderTextColor={palette.muted}
                      value={partialPaidInput}
                      onChangeText={handlePartialInputChange}
                    />
                  )}
                </View>
              </View>

              {/* Payment Status & Remaining Strip */}
              <View
                style={[
                  styles.paymentMetaBar,
                  {
                    backgroundColor:
                      remainingRupees > 0 ? palette.cardSub : palette.greenTint,
                    borderColor:
                      remainingRupees > 0 ? palette.orange : palette.green,
                  },
                ]}
              >
                <View style={styles.inlineGap8}>
                  {remainingRupees > 0 ? (
                    <AlertTriangle size={15} color={palette.orange} />
                  ) : (
                    <CheckCircle2 size={15} color={palette.green} />
                  )}
                  <Text
                    style={{
                      color: remainingRupees > 0 ? palette.orange : palette.green,
                      fontSize: 12.5,
                      fontWeight: '700',
                    }}
                  >
                    {paymentStatusText}
                  </Text>
                </View>

                <Text style={[styles.secondaryLabel, { color: palette.text, fontWeight: '600' }]}>
                  {t('Remaining:', 'बाकी:')} ₹{remainingRupees.toLocaleString('en-IN')}
                </Text>
              </View>

              {/* Attached Bill Summary Block inside Customer & Payment Card */}
              <View
                style={[
                  styles.attachedSummaryBlock,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {t('Bill Summary', 'बिल सारांश')}
                </Text>

                <View style={styles.summaryRow}>
                  <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                    {t('Base Subtotal', 'मूल राशि')}
                  </Text>
                  <Text style={[styles.bodyBold, { color: palette.text }]}>
                    ₹{baseSubtotalRupees.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                    {t('Rate Difference', 'रेट अंतर')}
                  </Text>
                  <Text
                    style={[
                      styles.bodyBold,
                      { color: rateDiffRupees < 0 ? palette.green : palette.text },
                    ]}
                  >
                    {rateDiffRupees === 0
                      ? '₹0'
                      : `${rateDiffRupees > 0 ? '+' : ''}₹${rateDiffRupees.toLocaleString('en-IN')}`}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                    {t('Paid Amount', 'जमा राशि')}
                  </Text>
                  <Text style={[styles.bodyBold, { color: palette.green }]}>
                    ₹{paidRupees.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                    {t('Balance Due', 'बकाया राशि')}
                  </Text>
                  <Text
                    style={[
                      styles.bodyBold,
                      { color: remainingRupees > 0 ? palette.red : palette.green },
                    ]}
                  >
                    ₹{remainingRupees.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={[styles.grandTotalRow, { borderTopColor: palette.border }]}>
                  <Text style={[styles.sectionTitle, { color: palette.text }]}>
                    {t('Grand Total', 'कुल देय राशि')}
                  </Text>
                  <Text style={[styles.grandTotalValue, { color: palette.blue }]}>
                    {formatINR(grandTotalPaise)}
                  </Text>
                </View>
              </View>

              {!!formErrorMsg && (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: 'rgba(220, 38, 38, 0.08)',
                      borderColor: palette.red,
                    },
                  ]}
                >
                  <AlertTriangle size={15} color={palette.red} />
                  <Text style={{ color: palette.red, fontSize: 12.5, fontWeight: '600', flex: 1 }}>
                    {formErrorMsg}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                disabled={isSubmittingBill || cartLines.length === 0}
                style={[
                  styles.completeBillingBtn,
                  {
                    backgroundColor:
                      isSubmittingBill || cartLines.length === 0
                        ? palette.border
                        : palette.blue,
                  },
                ]}
                onPress={handleOpenBillReview}
              >
                <Check
                  size={17}
                  color={
                    isSubmittingBill || cartLines.length === 0
                      ? palette.muted
                      : '#FFFFFF'
                  }
                />
                <Text
                  style={{
                    color:
                      isSubmittingBill || cartLines.length === 0
                        ? palette.muted
                        : '#FFFFFF',
                    fontSize: 14,
                    fontWeight: '700',
                  }}
                >
                  {t('Review & Complete Billing', 'सामान जांचें व बिल बनाएं')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Right (~40%): Selected Products Order List */}
          <View style={styles.summaryColumn}>
            <View
              style={[
                styles.orderItemsCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionTitle, { color: palette.text }]}>
                  {t('Selected Products', 'चुने हुए सामान')} ({cartLines.length})
                </Text>
                <Text style={[styles.captionText, { color: palette.muted }]}>
                  {t('Edit rate & warranty', 'रेट व वारंटी बदलें')}
                </Text>
              </View>

              <ScrollView
                style={styles.stepTwoItemsScroll}
                contentContainerStyle={{ gap: 10 }}
                showsVerticalScrollIndicator={false}
              >
                {cartLines.map((ln) => {
                  const lineRateNum = getLineRateNum(ln);
                  const lineWarNum = getLineWarrantyNum(ln);
                  const unitPrice = (ln.product?.sellPricePaise || 0) / 100;
                  const rateChanged = lineRateNum !== unitPrice;
                  const expLabel = getExpiryPreview(billDate, lineWarNum);

                  return (
                    <View
                      key={ln.key}
                      style={[
                        styles.orderLineCard,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                    >
                      <View style={styles.rowBetween}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            numberOfLines={1}
                            style={[styles.bodyBold, { color: palette.text }]}
                          >
                            {ln.product?.name}
                          </Text>
                          <Text style={[styles.captionText, { color: palette.muted }]}>
                            {t('Unit:', 'यूनिट:')} ₹{unitPrice.toLocaleString('en-IN')} • {ln.qty}{' '}
                            {ln.product?.unit || 'pc'}
                          </Text>
                        </View>

                        <Text
                          style={{
                            color: palette.blue,
                            fontSize: 15,
                            fontWeight: '700',
                          }}
                        >
                          ₹{(ln.qty * lineRateNum).toLocaleString('en-IN')}
                        </Text>

                        <TouchableOpacity
                          onPress={() => handleRemoveLine(ln.key)}
                          accessibilityLabel={t('Remove item', 'सामान हटाएं')}
                        >
                          <Trash2 size={14} color={palette.red} />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.orderEditRow}>
                        <View style={styles.qtyRowCompact}>
                          <TouchableOpacity
                            style={[
                              styles.qtyStepBtn,
                              { backgroundColor: palette.card, borderColor: palette.border },
                            ]}
                            onPress={() => handleUpdateQty(ln.key, -1)}
                          >
                            <Minus size={11} color={palette.text} />
                          </TouchableOpacity>
                          <Text style={[styles.qtyValueText, { color: palette.text }]}>
                            {ln.qty}
                          </Text>
                          <TouchableOpacity
                            style={[
                              styles.qtyStepBtn,
                              { backgroundColor: palette.card, borderColor: palette.border },
                            ]}
                            onPress={() => handleUpdateQty(ln.key, 1)}
                          >
                            <Plus size={11} color={palette.text} />
                          </TouchableOpacity>
                        </View>

                        <View style={styles.inlineGap6}>
                          <Text style={[styles.captionText, { color: palette.muted }]}>
                            {t('Rate ₹', 'रेट ₹')}
                          </Text>
                          <TextInput
                            style={[
                              styles.miniEditInput,
                              {
                                width: 76,
                                backgroundColor: palette.card,
                                borderColor: rateChanged ? palette.blue : palette.border,
                                color: palette.text,
                              },
                            ]}
                            keyboardType="numeric"
                            value={ln.rateInput}
                            onChangeText={(txt) => handleChangeLineRate(ln.key, txt)}
                          />
                        </View>

                        <View style={styles.inlineGap6}>
                          <Text style={[styles.captionText, { color: palette.muted }]}>
                            {t('Warranty', 'वारंटी')}
                          </Text>
                          <TextInput
                            style={[
                              styles.miniEditInput,
                              {
                                width: 56,
                                backgroundColor: palette.card,
                                borderColor: palette.border,
                                color: palette.text,
                              },
                            ]}
                            keyboardType="numeric"
                            placeholder="0"
                            value={ln.warrantyInput}
                            onChangeText={(txt) => handleChangeLineWarranty(ln.key, txt)}
                          />
                        </View>
                      </View>

                      <Text style={[styles.captionText, { color: palette.muted }]}>
                        {lineWarNum > 0
                          ? `${lineWarNum}M ${t('Warranty', 'वारंटी')} • ${t('Exp:', 'समाप्त:')} ${expLabel}`
                          : t('No Warranty', 'बिना वारंटी')}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </View>
      )}

      {/* ================= PRE-BILL PRODUCT & DETAILS CONFIRMATION POPUP ================= */}
      <Modal
        visible={showReviewModal && !confirmedBill}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReviewModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.card, borderColor: palette.blue },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.inlineGap10}>
                <AlertTriangle size={22} color={palette.blue} />
                <Text style={[styles.sectionTitle, { color: palette.text }]}>
                  {t('Confirm Items Before Billing', 'बिल से पहले सामान जांचें')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowReviewModal(false)}
                accessibilityLabel={t('Close confirmation', 'बंद करें')}
              >
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
              {t(
                'Verify that these are the exact products, quantities, and rates to bill:',
                'पुष्टि करें कि इन्हीं सामान, मात्रा और रेट का बिल बनाना है:'
              )}
            </Text>

            <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={{ gap: 8 }}>
              {cartLines.map((ln) => {
                const r = getLineRateNum(ln);
                const w = getLineWarrantyNum(ln);
                return (
                  <View
                    key={ln.key}
                    style={[
                      styles.reviewItemRow,
                      { backgroundColor: palette.cardSub, borderColor: palette.border },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text numberOfLines={1} style={[styles.bodyBold, { color: palette.text }]}>
                        {ln.product?.name}
                      </Text>
                      <Text style={[styles.captionText, { color: palette.muted }]}>
                        {ln.qty} {ln.product?.unit || 'pc'} × ₹{r.toLocaleString('en-IN')} •{' '}
                        {w > 0 ? `${w}M ${t('Warranty', 'वारंटी')}` : t('No Warranty', 'बिना वारंटी')}
                      </Text>
                    </View>
                    <Text style={{ color: palette.blue, fontSize: 14, fontWeight: '700' }}>
                      ₹{(ln.qty * r).toLocaleString('en-IN')}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>

            <View
              style={[
                styles.modalDetailsBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.summaryRow}>
                <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                  {t('Customer', 'ग्राहक')}
                </Text>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {custName.trim()} ({custPhone.replace(/\D/g, '')})
                </Text>
              </View>

              {!!custAddress.trim() && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                    {t('Address', 'पता')}
                  </Text>
                  <Text style={[styles.bodyBold, { color: palette.text }]}>
                    {custAddress.trim()}
                  </Text>
                </View>
              )}

              <View style={styles.summaryRow}>
                <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                  {t('Payment', 'भुगतान')}
                </Text>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {paymentPlan === 'partial'
                    ? t('Partial Payment', 'आंशिक भुगतान')
                    : t('Full Payment', 'पूरा भुगतान')}{' '}
                  ({paymentMode}) • {t('Paid:', 'जमा:')} ₹{paidRupees.toLocaleString('en-IN')} •{' '}
                  {t('Due:', 'बाकी:')} ₹{remainingRupees.toLocaleString('en-IN')}
                </Text>
              </View>

              <View style={[styles.grandTotalRow, { borderTopColor: palette.border }]}>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {t('Grand Total', 'कुल राशि')}
                </Text>
                <Text style={{ color: palette.blue, fontSize: 21, fontWeight: '700' }}>
                  {formatINR(grandTotalPaise)}
                </Text>
              </View>
            </View>

            <View style={styles.wrapGap10}>
              <TouchableOpacity
                disabled={isSubmittingBill}
                style={[
                  styles.secondaryActionBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => setShowReviewModal(false)}
              >
                <ArrowLeft size={15} color={palette.text} />
                <Text style={{ color: palette.text, fontSize: 13, fontWeight: '600' }}>
                  {t('Check / Edit', 'बदलें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={isSubmittingBill}
                style={[
                  styles.newBillActionBtn,
                  { backgroundColor: isSubmittingBill ? palette.border : palette.blue },
                ]}
                onPress={handleExecuteConfirmedBill}
              >
                <Check size={16} color="#FFFFFF" />
                <Text style={styles.whiteBtnLabel}>
                  {isSubmittingBill
                    ? t('Generating...', 'बन रहा है...')
                    : t('Yes, Generate Bill', 'हाँ, बिल बनाएं')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= FINAL BILL GENERATED CONFIRMATION POPUP MODAL ================= */}
      <Modal
        visible={Boolean(confirmedBill)}
        transparent
        animationType="fade"
        onRequestClose={handleStartNewBill}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.card, borderColor: palette.green },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.inlineGap12}>
                <View
                  style={[
                    styles.confirmBadgeIcon,
                    { backgroundColor: palette.greenTint },
                  ]}
                >
                  <CheckCircle2 size={28} color={palette.green} />
                </View>

                <View style={{ gap: 2 }}>
                  <Text style={{ color: palette.green, fontSize: 12, fontWeight: '700' }}>
                    {t('BILL GENERATED SUCCESSFULLY', 'बिल सफलतापूर्वक बन गया')}
                  </Text>
                  <Text style={[styles.sectionTitle, { color: palette.text }]}>
                    {confirmedBill?.billNo}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleStartNewBill}
                accessibilityLabel={t('Close modal', 'बंद करें')}
              >
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.modalDetailsBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.summaryRow}>
                <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                  {t('Customer', 'ग्राहक')}
                </Text>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {confirmedBill?.customerName} ({confirmedBill?.customerPhone})
                </Text>
              </View>

              {!!confirmedBill?.customerAddress && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                    {t('Address', 'पता')}
                  </Text>
                  <Text style={[styles.bodyBold, { color: palette.text }]}>
                    {confirmedBill.customerAddress}
                  </Text>
                </View>
              )}

              <View style={styles.summaryRow}>
                <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                  {t('Items', 'सामान')}
                </Text>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {confirmedBill?.productName} × {confirmedBill?.qty}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.secondaryLabel, { color: palette.muted }]}>
                  {t('Payment', 'भुगतान')}
                </Text>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {confirmedBill?.paymentType === 'Partial'
                    ? t('Partial', 'आंशिक')
                    : t('Full', 'पूरा')}{' '}
                  ({confirmedBill?.paymentMode}) • {t('Paid:', 'जमा:')}{' '}
                  {formatINR(confirmedBill?.paidPaise || 0)}
                </Text>
              </View>

              <View style={[styles.grandTotalRow, { borderTopColor: palette.border }]}>
                <Text style={[styles.bodyBold, { color: palette.text }]}>
                  {t('Total Amount', 'कुल राशि')}
                </Text>
                <Text style={{ color: palette.blue, fontSize: 22, fontWeight: '700' }}>
                  {formatINR(confirmedBill?.totalPaise || 0)}
                </Text>
              </View>
            </View>

            <View style={styles.wrapGap10}>
              <TouchableOpacity
                style={[
                  styles.secondaryActionBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() =>
                  openReceiptPdfOrPrint(confirmedBill as any, confirmedStatusLabel)
                }
              >
                <FileText size={15} color={palette.text} />
                <Text style={{ color: palette.text, fontSize: 13, fontWeight: '600' }}>
                  {t('PDF / Print', 'PDF / प्रिंट')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.whatsappActionBtn,
                  { backgroundColor: palette.green },
                ]}
                onPress={() =>
                  sendReceiptToCustomerWhatsApp(
                    confirmedBill as any,
                    confirmedStatusLabel
                  )
                }
              >
                <MessageCircle size={15} color="#FFFFFF" />
                <Text style={styles.whiteBtnLabel}>
                  {t('WhatsApp', 'व्हाट्सएप')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.newBillActionBtn,
                  { backgroundColor: palette.blue },
                ]}
                onPress={handleStartNewBill}
              >
                <Plus size={15} color="#FFFFFF" />
                <Text style={styles.whiteBtnLabel}>
                  {t('New Bill', 'नया बिल')}
                </Text>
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
    gap: 20,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  inlineGap6: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  inlineGap12: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowGap8: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wrapGap8: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  wrapGap10: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
  },
  wrapGap12: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  bodyBold: {
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  captionText: {
    fontSize: 12,
    fontWeight: '500',
  },

  stepperBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  stepItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabelText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  stepConnector: {
    width: 1,
    height: 32,
    marginHorizontal: 16,
  },

  stepOneColumns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    alignItems: 'flex-start',
  },
  catalogColumn: {
    flex: 1.85,
    minWidth: 460,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  cartColumn: {
    flex: 1,
    minWidth: 320,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  quickItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickDrawer: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  actionBtnCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  whiteBtnLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchField: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  catalogGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  productCard: {
    width: 220,
    flexGrow: 1,
    maxWidth: 265,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    justifyContent: 'space-between',
  },
  productCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  productThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: '#E2E8F0',
  },
  productCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  addCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },

  clearCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  emptyCartState: {
    paddingVertical: 38,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  cartItemsScroll: {
    maxHeight: 390,
  },
  cartLineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  qtyRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  qtyStepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValueText: {
    fontSize: 13,
    fontWeight: '700',
    minWidth: 18,
    textAlign: 'center',
  },
  cartSummaryFooter: {
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  primaryBtnFull: {
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },

  stepTwoColumns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    alignItems: 'flex-start',
  },
  customerColumn: {
    flex: 1.5,
    minWidth: 440,
    padding: 22,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  summaryColumn: {
    flex: 1,
    minWidth: 340,
    gap: 18,
  },
  backActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  walkInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  formStack: {
    gap: 14,
  },
  twoColFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    alignItems: 'flex-end',
  },
  inputBase: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  lockedAmountBox: {
    justifyContent: 'center',
  },
  calendarBtn: {
    width: 44,
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '700',
  },
  daysMatrix: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayBlank: {
    width: '14.28%',
    height: 32,
  },
  dayBtn: {
    width: '13.5%',
    margin: '0.39%',
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedWrap: {
    flexDirection: 'row',
    height: 44,
    padding: 4,
    borderRadius: 11,
    borderWidth: 1,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  paymentMetaBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 11,
    borderWidth: 1,
  },
  attachedSummaryBlock: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 9,
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    marginTop: 4,
    borderTopWidth: 1,
  },
  grandTotalValue: {
    fontSize: 25,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  completeBillingBtn: {
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  orderItemsCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  stepTwoItemsScroll: {
    maxHeight: 460,
  },
  orderLineCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  orderEditRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  miniEditInput: {
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    fontSize: 13,
    fontWeight: '600',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 500,
    padding: 22,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 16,
  },
  reviewItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalDetailsBox: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  confirmBadgeIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionBtn: {
    flex: 1,
    minWidth: 120,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  whatsappActionBtn: {
    flex: 1.2,
    minWidth: 130,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  newBillActionBtn: {
    flex: 1,
    minWidth: 120,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});