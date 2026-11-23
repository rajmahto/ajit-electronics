import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
  Animated,
} from 'react-native';
import Svg, { Path, Circle, Line, Defs, LinearGradient, Stop } from 'react-native-svg';
import {
  LayoutDashboard,
  Receipt,
  Package,
  Wallet,
  ChartNoAxesCombined,
  Wrench,
  Database,
  Settings,
  LogOut,
  Sun,
  Moon,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Languages,
  Search,
  CheckCircle2,
  X,
  FileText,
  MessageCircle,
  Plus,
  Upload,
  Camera,
  Image as ImageIcon,
  Check,
  ShoppingCart,
  ArrowUpRight,
  Calendar,
  User,
  Bell,
  IndianRupee,
  BarChart3,
  MapPin,
  Phone,
} from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import {
  useInventory,
  SummaryPeriod,
  PaymentMode,
  BillingRecord,
} from '../context/InventoryContext';
import { useRepair } from '../context/RepairContext';
import { BUSINESS_CONFIG } from '../config/business.config';
import {
  openReceiptPdfOrPrint,
  sendReceiptToCustomerWhatsApp,
} from '../utils/receiptShare';
import {
  pickPhotoFromDesktopFile,
  pickPhotoFromPhoneGallery,
  takePhotoWithPhoneCamera,
} from '../utils/photoPicker';
import {
  getAutoProductPhoto,
  ProductCategoryKey,
} from '../utils/catalogImages';

type DesktopPageTab =
  | 'overview'
  | 'billing'
  | 'inventory'
  | 'ledger'
  | 'analysis'
  | 'repairs'
  | 'records'
  | 'settings';

type ChartRange = '7d' | '30d' | 'custom';

const getTodayIso = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getTodayDisplay = (): string =>
  new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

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

export const DesktopBillingPage: React.FC = () => {
  const langCtx = useLanguage() as {
    lang?: 'en' | 'hi';
    setLang?: (next: 'en' | 'hi') => void;
    toggleLang?: () => void;
    t: (en: string, hi: string) => string;
  };
  const lang: 'en' | 'hi' = langCtx.lang || 'en';
  const t = langCtx.t;

  const handleToggleLanguage = () => {
    if (typeof langCtx.setLang === 'function') {
      langCtx.setLang(lang === 'en' ? 'hi' : 'en');
    } else if (typeof langCtx.toggleLang === 'function') {
      langCtx.toggleLang();
    }
  };

  const {
    theme,
    toggleTheme,
    colors,
    setRoute,
    setIsOwnerAuthenticated,
    isShopOpen,
    toggleShopOpen,
  } = useTheme();

  const {
    items,
    bills,
    transactions,
    recordPurchase,
    recordExpense,
    recordPaymentOut,
    recordSaleAndBill,
    addNewProduct,
    getSalesSummary,
    getProductSalesBreakdown,
    isWarrantyExpired,
  } = useInventory();

  const { pendingRequests, acceptedRequests, acceptRequest } = useRepair();

  const isDark = theme === 'dark';
  const isWebDesktop = Platform.OS === 'web';

  const palette = useMemo(() => {
    const blue = '#2563EB';
    if (!isDark) {
      return {
        isDark: false,
        sidebarBg: '#0F172A',
        sidebarBorder: '#1E293B',
        sidebarText: '#E2E8F0',
        sidebarMuted: '#94A3B8',
        bg: '#F4F6FA',
        card: '#FFFFFF',
        cardSub: '#F8FAFC',
        border: '#E2E8F0',
        text: colors.text || '#0F172A',
        muted: colors.textMuted || '#64748B',
        blue,
        blueTint: '#EFF6FF',
        green: '#059669',
        greenTint: '#ECFDF5',
        purple: '#7C3AED',
        purpleTint: '#F3E8FF',
        orange: '#D97706',
        orangeTint: '#FFFBEB',
        red: '#DC2626',
        redTint: '#FEF2F2',
      };
    }

    return {
      isDark: true,
      sidebarBg: '#090F1C',
      sidebarBorder: '#1E293B',
      sidebarText: '#F8FAFC',
      sidebarMuted: '#94A3B8',
      bg: '#0B1220',
      card: '#111C2E',
      cardSub: '#172338',
      border: '#263449',
      text: colors.text || '#F8FAFC',
      muted: colors.textMuted || '#94A3B8',
      blue: '#3B82F6',
      blueTint: 'rgba(59, 130, 246, 0.14)',
      green: '#10B981',
      greenTint: 'rgba(16, 185, 129, 0.14)',
      purple: '#A855F7',
      purpleTint: 'rgba(168, 85, 247, 0.14)',
      orange: '#F59E0B',
      orangeTint: 'rgba(245, 158, 11, 0.14)',
      red: '#EF4444',
      redTint: 'rgba(239, 68, 68, 0.14)',
    };
  }, [isDark, colors.text, colors.textMuted]);

  const [activeTab, setActiveTab] = useState<DesktopPageTab>('overview');
  const [chartRange, setChartRange] = useState<ChartRange>('7d');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 160,
      useNativeDriver: false,
    }).start();
  }, [activeTab, fadeAnim]);

  // Billing states
  const [searchQuery, setSearchQuery] = useState('');
  const [billingCat, setBillingCat] = useState<'all' | ProductCategoryKey>('all');
  const [selectedProdId, setSelectedProdId] = useState<string>(items[0]?.id || 'p1');
  const activeProd = items.find((i) => i.id === selectedProdId) || items[0];

  const [billDate, setBillDate] = useState<string>(getTodayIso());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [custName, setCustName] = useState<string>('');
  const [custPhone, setCustPhone] = useState<string>('');
  const [billQty, setBillQty] = useState<string>('1');
  const [billRate, setBillRate] = useState<string>(
    activeProd ? String(activeProd.sellPricePaise / 100) : ''
  );
  const [paidInput, setPaidInput] = useState<string>('');
  const [billWarranty, setBillWarranty] = useState<string>(
    activeProd ? String(activeProd.warrantyMonths) : '0'
  );
  const [selectedBill, setSelectedBill] = useState<BillingRecord | null>(bills[0] || null);

  useEffect(() => {
    if (activeProd) {
      const rateStr = String(activeProd.sellPricePaise / 100);
      setBillRate(rateStr);
      setPaidInput(rateStr);
      setBillWarranty(String(activeProd.warrantyMonths));
    }
  }, [activeProd]);

  // Inventory states
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('Havells');
  const [newCategory, setNewCategory] = useState<ProductCategoryKey>('wiring');
  const [newPhotoUri, setNewPhotoUri] = useState<string>(() =>
    getAutoProductPhoto('', 'wiring')
  );
  const [manualPhoto, setManualPhoto] = useState(false);
  const [newQuality, setNewQuality] = useState('ISI / Heavy Grade');
  const [newUnit, setNewUnit] = useState('Piece');
  const [newCost, setNewCost] = useState('');
  const [newSell, setNewSell] = useState('');
  const [newStock, setNewStock] = useState('12');
  const [newWarranty, setNewWarranty] = useState('12');
  const [stockFilterCat, setStockFilterCat] = useState<'all' | ProductCategoryKey>('all');

  useEffect(() => {
    if (!manualPhoto) {
      setNewPhotoUri(getAutoProductPhoto(newName, newCategory));
    }
  }, [newName, newCategory, manualPhoto]);

  // Ledger states
  const [purProdId, setPurProdId] = useState<string>(items[0]?.id || 'p1');
  const [purQty, setPurQty] = useState<string>('5');
  const [purRate, setPurRate] = useState<string>('1000');
  const [purMode, setPurMode] = useState<PaymentMode>('UPI');
  const [purNote, setPurNote] = useState<string>('');

  const [expTitle, setExpTitle] = useState<string>('');
  const [expAmt, setExpAmt] = useState<string>('');
  const [expMode, setExpMode] = useState<PaymentMode>('Cash');
  const [expNote, setExpNote] = useState<string>('');

  const [payParty, setPayParty] = useState<string>('');
  const [payAmt, setPayAmt] = useState<string>('');
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [payNote, setPayNote] = useState<string>('');

  // Earnings period state
  const [earningPeriod, setEarningPeriod] = useState<SummaryPeriod>('today');

  // Settings states
  const [shopHeaderName, setShopHeaderName] = useState<string>(BUSINESS_CONFIG.name);
  const [shopPhone, setShopPhone] = useState<string>(BUSINESS_CONFIG.primaryPhone);
  const [shopAddress, setShopAddress] = useState<string>(BUSINESS_CONFIG.location);
  const [billPrefix, setBillPrefix] = useState<string>('BILL');
  const [defaultWarrantyMonths, setDefaultWarrantyMonths] = useState<string>('12');
  const [autoWhatsappPrompt, setAutoWhatsappPrompt] = useState<boolean>(true);

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const todaySummary = getSalesSummary('today');
  const weeklySummary = getSalesSummary('weekly');
  const monthlySummary = getSalesSummary('monthly');
  const yearlySummary = getSalesSummary('yearly');
  const activeEarningSummary = getSalesSummary(earningPeriod);
  const productBreakdown = getProductSalesBreakdown(earningPeriod);

  const lowStockItems = useMemo(
    () => items.filter((i) => i.currentStock <= 5),
    [items]
  );
  const lowStockCount = lowStockItems.length;

  const totalPendingOutPaise = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'payment_out')
        .reduce((s, tx) => s + tx.totalPaise, 0),
    [transactions]
  );

  // Build chart series from real bills (with clean fallback curve when sparse)
  const chartPoints = useMemo(() => {
    const labels =
      chartRange === '7d'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : chartRange === '30d'
        ? ['W1', 'W2', 'W3', 'W4']
        : ['Q1', 'Q2', 'Q3', 'Q4'];

    const bucketTotals = new Array(labels.length).fill(0);
    bills.forEach((b, idx) => {
      const slot = idx % labels.length;
      bucketTotals[slot] += Math.round(b.totalPaise / 100);
    });

    const hasRealSales = bucketTotals.some((v) => v > 0);
    const values = hasRealSales
      ? bucketTotals
      : labels.map((_, i) => (i + 1) * 2400);

    const maxVal = Math.max(5000, ...values);
    return { labels, values, maxVal };
  }, [bills, chartRange]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((it) => {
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

  const qtyNum = Math.max(1, Number(billQty) || 1);
  const rateNum = Math.max(0, Number(billRate) || 0);
  const warNum = Math.max(0, Number(billWarranty) || 0);
  const liveTotalRupees = qtyNum * rateNum;
  const liveTotalPaise = Math.round(liveTotalRupees * 100);
  const paidRupees = paidInput === '' ? liveTotalRupees : Math.max(0, Number(paidInput) || 0);
  const dueRupees = Math.max(0, Math.round((liveTotalRupees - paidRupees) * 100) / 100);
  const liveExpiry = getExpiryPreview(billDate, warNum);
  const baseRateRupees = activeProd ? activeProd.sellPricePaise / 100 : 0;
  const rateDiff = Math.round((rateNum - baseRateRupees) * 100) / 100;

  const handleConfirmSale = () => {
    if (!activeProd) return;
    const res = recordSaleAndBill({
      productId: activeProd.id,
      qty: Number(billQty),
      sellRateRupees: Number(billRate),
      paymentMode,
      billDateInput: billDate,
      customerName: custName,
      customerPhone: custPhone,
      warrantyMonths: Number.isFinite(warNum) ? warNum : 0,
    });

    if (!res.ok) {
      Alert.alert(t('Billing Error', 'बिलिंग त्रुटि'), res.message || '');
      return;
    }

    const formattedBill: BillingRecord | undefined = res.bill
      ? {
          ...res.bill,
          billNo: `${(billPrefix || 'BILL').trim()}-${res.bill.billNo.replace(/^[A-Z]+-/, '')}`,
        }
      : undefined;

    if (formattedBill) {
      setSelectedBill(formattedBill);
    }

    setCustName('');
    setCustPhone('');
    setBillQty('1');

    const statusLabel =
      formattedBill && formattedBill.warrantyMonths > 0
        ? isWarrantyExpired(formattedBill)
          ? t('Warranty Completed', 'वारंटी समाप्त')
          : t('Warranty Active', 'वारंटी चालू')
        : t('No Warranty', 'कोई वारंटी नहीं');

    if (autoWhatsappPrompt && formattedBill && formattedBill.customerPhone) {
      Alert.alert(
        t('Sale Confirmed', 'बिक्री कन्फर्म'),
        `${formattedBill.billNo} • ${formatINR(formattedBill.totalPaise)}`,
        [
          {
            text: t('Send WhatsApp Receipt', 'व्हाट्सएप रसीद भेजें'),
            onPress: () => sendReceiptToCustomerWhatsApp(formattedBill, statusLabel),
          },
          { text: t('Done', 'ठीक है'), style: 'cancel' },
        ]
      );
    } else {
      Alert.alert(
        t('Sale Confirmed', 'बिक्री कन्फर्म'),
        `${formattedBill?.billNo || ''} • ${formatINR(formattedBill?.totalPaise || 0)}`
      );
    }
  };

  const handleDesktopFile = async () => {
    const uri = await pickPhotoFromDesktopFile();
    if (uri) {
      setNewPhotoUri(uri);
      setManualPhoto(true);
    }
  };

  const handleCamera = async () => {
    const uri = await takePhotoWithPhoneCamera();
    if (uri) {
      setNewPhotoUri(uri);
      setManualPhoto(true);
    }
  };

  const handleGallery = async () => {
    const uri = await pickPhotoFromPhoneGallery();
    if (uri) {
      setNewPhotoUri(uri);
      setManualPhoto(true);
    }
  };

  const handleAddProduct = () => {
    const c = Number(newCost);
    const s = Number(newSell);
    const st = Number(newStock);
    const w = Number(newWarranty);

    if (!newName.trim() || !Number.isFinite(c) || c <= 0 || !Number.isFinite(s) || s <= 0) {
      Alert.alert(
        t('Missing Info', 'जानकारी अधूरी है'),
        t('Enter product name, cost rate and selling rate.', 'प्रोडक्ट का नाम, खरीद रेट और बिक्री रेट डालें।')
      );
      return;
    }

    addNewProduct({
      name: newName,
      brand: newBrand.trim() || 'Generic',
      imageUri: newPhotoUri || getAutoProductPhoto(newName, newCategory),
      category: newCategory,
      quality: newQuality,
      unit: newUnit,
      costRupees: c,
      sellRupees: s,
      openingStock: Number.isFinite(st) ? st : 0,
      warrantyMonths: Number.isFinite(w) ? w : 0,
    });

    setNewName('');
    setNewCost('');
    setNewSell('');
    setNewStock('12');
    setManualPhoto(false);
    setNewPhotoUri(getAutoProductPhoto('', newCategory));

    Alert.alert(t('Added to Stock', 'स्टॉक में जुड़ गया'));
  };

  const currentReceipt = selectedBill || bills[0] || null;
  const receiptExpired = currentReceipt ? isWarrantyExpired(currentReceipt) : false;
  const receiptStatusLabel = receiptExpired
    ? t('Warranty Completed', 'वारंटी समाप्त')
    : t('Warranty Active', 'वारंटी चालू');

  const navItems: {
    id: DesktopPageTab;
    en: string;
    hi: string;
    Icon: React.ComponentType<any>;
  }[] = [
    { id: 'overview', en: 'Dashboard', hi: 'डैशबोर्ड', Icon: LayoutDashboard },
    { id: 'inventory', en: 'Products', hi: 'सामान', Icon: Package },
    { id: 'billing', en: 'Billing', hi: 'बिलिंग', Icon: Receipt },
    { id: 'records', en: 'Sales History', hi: 'बिक्री रिकॉर्ड', Icon: Database },
    { id: 'ledger', en: 'Purchase & Expense', hi: 'खरीद व खर्च', Icon: ShoppingCart },
    { id: 'analysis', en: 'Earnings & Reports', hi: 'कमाई व रिपोर्ट', Icon: ChartNoAxesCombined },
    { id: 'repairs', en: 'Repairs', hi: 'रिपेयर', Icon: Wrench },
    { id: 'settings', en: 'Settings', hi: 'सेटिंग्स', Icon: Settings },
  ];

  const visibleStockItems = items.filter((it) =>
    stockFilterCat === 'all' ? true : it.category === stockFilterCat
  );

  // Chart SVG dimensions
  const chartW = 540;
  const chartH = 185;
  const padL = 42;
  const padR = 16;
  const padT = 14;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const coords = chartPoints.values.map((val, i) => {
    const x =
      chartPoints.values.length === 1
        ? padL + plotW / 2
        : padL + (i / (chartPoints.values.length - 1)) * plotW;
    const ratio = Math.min(1, Math.max(0, val / chartPoints.maxVal));
    const y = padT + plotH - ratio * plotH;
    return { x, y, val };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <View style={styles.shell}>
        {/* Left Navigation Sidebar (Reference Navy Style) */}
        <View
          style={[
            styles.sidebar,
            { backgroundColor: palette.sidebarBg, borderColor: palette.sidebarBorder },
          ]}
        >
          <View style={styles.sideTop}>
            <View style={styles.brandBlock}>
              <Text style={styles.monogramText}>AE</Text>
              <Text style={[styles.brandNameSide, { color: palette.sidebarText }]}>
                {shopHeaderName}
              </Text>
            </View>
          </View>

          <ScrollView style={styles.navScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.navStack}>
              {navItems.map(({ id, en, hi, Icon }) => {
                const active = activeTab === id;
                return (
                  <TouchableOpacity
                    key={id}
                    style={[
                      styles.navBtn,
                      active && { backgroundColor: palette.blue },
                    ]}
                    onPress={() => setActiveTab(id)}
                  >
                    <Icon
                      size={18}
                      color={active ? '#FFFFFF' : palette.sidebarMuted}
                    />
                    <Text
                      style={[
                        styles.navLabel,
                        { color: active ? '#FFFFFF' : palette.sidebarText },
                      ]}
                    >
                      {t(en, hi)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={[styles.sideBottom, { borderTopColor: palette.sidebarBorder }]}>
            <View style={styles.addrRow}>
              <MapPin size={13} color={palette.sidebarMuted} />
              <Text numberOfLines={2} style={[styles.addrText, { color: palette.sidebarMuted }]}>
                {shopAddress}
              </Text>
            </View>
            <View style={styles.addrRow}>
              <Phone size={13} color={palette.sidebarMuted} />
              <Text style={[styles.addrText, { color: palette.sidebarMuted }]}>
                {shopPhone}
              </Text>
            </View>

            <View style={styles.utilGrid}>
              <TouchableOpacity
                style={[styles.miniUtilBtn, { borderColor: palette.sidebarBorder }]}
                onPress={handleToggleLanguage}
              >
                <Languages size={14} color={palette.sidebarText} />
                <Text style={[styles.miniUtilLabel, { color: palette.sidebarText }]}>
                  {lang === 'en' ? 'EN' : 'HI'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.miniUtilBtn, { borderColor: palette.sidebarBorder }]}
                onPress={toggleTheme}
              >
                {isDark ? (
                  <Sun size={14} color={palette.orange} />
                ) : (
                  <Moon size={14} color={palette.sidebarText} />
                )}
                <Text style={[styles.miniUtilLabel, { color: palette.sidebarText }]}>
                  {isDark ? t('Light', 'लाइट') : t('Dark', 'डार्क')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.utilGrid}>
              <TouchableOpacity
                style={[styles.miniUtilBtn, { borderColor: palette.sidebarBorder }]}
                onPress={() => setRoute('customer')}
              >
                <Text style={[styles.miniUtilLabel, { color: palette.sidebarText }]}>
                  {t('Customer', 'कस्टमर')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.miniUtilBtn, { borderColor: palette.sidebarBorder }]}
                onPress={() => {
                  setIsOwnerAuthenticated(false);
                  setRoute('customer');
                }}
              >
                <LogOut size={14} color={palette.red} />
                <Text style={[styles.miniUtilLabel, { color: palette.red }]}>
                  {t('Lock', 'लॉक')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Main Content Area */}
        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={styles.mainContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Header Bar */}
          <View style={styles.topHeader}>
            <View>
              <Text style={[styles.pageTitle, { color: palette.text }]}>
                {activeTab === 'overview'
                  ? shopHeaderName
                  : t(
                      navItems.find((n) => n.id === activeTab)?.en || 'Desk',
                      navItems.find((n) => n.id === activeTab)?.hi || 'डेस्क'
                    )}
              </Text>
              <Text style={[styles.pageSub, { color: palette.muted }]}>
                {activeTab === 'overview'
                  ? t(
                      'Shop Management & Billing System',
                      'दुकान प्रबंधन और बिलिंग सिस्टम'
                    )
                  : t(
                      'Electrical retail operations workspace for AJIT ENTERPRISES.',
                      'अजीत एंटरप्राइजेज के लिए दुकान प्रबंधन कार्यक्षेत्र।'
                    )}
              </Text>
            </View>

            <View style={styles.headerControls}>
              <View
                style={[
                  styles.datePill,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <Calendar size={14} color={palette.muted} />
                <Text style={[styles.datePillText, { color: palette.text }]}>
                  {getTodayDisplay()}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.shopStatusBtn,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
                onPress={toggleShopOpen}
              >
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: isShopOpen ? palette.green : palette.red },
                  ]}
                />
                <Text
                  style={{
                    color: isShopOpen ? palette.green : palette.red,
                    fontSize: 12,
                    fontWeight: '800',
                  }}
                >
                  {isShopOpen ? t('Open', 'खुला') : t('Closed', 'बंद')}
                </Text>
              </TouchableOpacity>

              <View
                style={[
                  styles.adminPill,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <User size={15} color={palette.text} />
                <Text style={[styles.adminPillText, { color: palette.text }]}>
                  {t('Admin', 'एडमिन')}
                </Text>
              </View>
            </View>
          </View>

          <Animated.View style={{ opacity: fadeAnim, gap: 18 }}>
            {/* 1. REFERENCE-STYLE DASHBOARD OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                {/* 4 Soft-Tinted Metric Cards */}
                <View style={styles.kpiRow}>
                  <TouchableOpacity
                    style={[
                      styles.kpiBox,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('analysis')}
                  >
                    <View
                      style={[
                        styles.kpiSquareIcon,
                        { backgroundColor: palette.blue },
                      ]}
                    >
                      <ShoppingCart size={20} color="#FFFFFF" />
                    </View>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>
                        {t("Today's Sales", 'आज की बिक्री')}
                      </Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>
                        {formatINR(todaySummary.totalSalesPaise)}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.kpiBox,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('inventory')}
                  >
                    <View
                      style={[
                        styles.kpiSquareIcon,
                        { backgroundColor: palette.green },
                      ]}
                    >
                      <Package size={20} color="#FFFFFF" />
                    </View>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>
                        {t('Total Products', 'कुल सामान')}
                      </Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>
                        {items.length}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.kpiBox,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('analysis')}
                  >
                    <View
                      style={[
                        styles.kpiSquareIcon,
                        { backgroundColor: palette.purple },
                      ]}
                    >
                      <BarChart3 size={20} color="#FFFFFF" />
                    </View>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>
                        {t('This Month Sales', 'इस महीने की बिक्री')}
                      </Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>
                        {formatINR(monthlySummary.totalSalesPaise)}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.kpiBox,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('analysis')}
                  >
                    <View
                      style={[
                        styles.kpiSquareIcon,
                        { backgroundColor: palette.orange },
                      ]}
                    >
                      <IndianRupee size={20} color="#FFFFFF" />
                    </View>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>
                        {t('Estimated Profit', 'अनुमानित मुनाफा')}
                      </Text>
                      <Text
                        style={[
                          styles.kpiVal,
                          {
                            color:
                              todaySummary.netProfitLossPaise < 0
                                ? palette.red
                                : palette.text,
                          },
                        ]}
                      >
                        {formatINR(Math.abs(todaySummary.netProfitLossPaise))}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Sales Overview Line Chart + Alerts Panel */}
                <View style={styles.dashMidRow}>
                  <View
                    style={[
                      styles.chartCard,
                      { backgroundColor: palette.card, borderColor: palette.border },
                    ]}
                  >
                    <View style={styles.chartHeader}>
                      <View style={styles.inlineRow}>
                        <BarChart3 size={18} color={palette.blue} />
                        <Text style={[styles.sectionCardTitle, { color: palette.text }]}>
                          {t('Sales Overview', 'बिक्री अवलोकन')}
                        </Text>
                      </View>

                      <View style={styles.wrapRow}>
                        {(
                          [
                            { id: '7d', label: t('7 Days', '7 दिन') },
                            { id: '30d', label: t('30 Days', '30 दिन') },
                            { id: 'custom', label: t('Custom', 'कस्टम') },
                          ] as { id: ChartRange; label: string }[]
                        ).map((rng) => {
                          const active = chartRange === rng.id;
                          return (
                            <TouchableOpacity
                              key={rng.id}
                              style={[
                                styles.rangeChip,
                                {
                                  backgroundColor: active
                                    ? palette.blue
                                    : palette.cardSub,
                                  borderColor: active
                                    ? palette.blue
                                    : palette.border,
                                },
                              ]}
                              onPress={() => setChartRange(rng.id)}
                            >
                              <Text
                                style={{
                                  color: active ? '#FFFFFF' : palette.text,
                                  fontSize: 11.5,
                                  fontWeight: '700',
                                }}
                              >
                                {rng.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ gap: 6 }}>
                        <Svg width={chartW} height={chartH}>
                          <Defs>
                            <LinearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                              <Stop offset="0%" stopColor={palette.blue} stopOpacity="0.22" />
                              <Stop offset="100%" stopColor={palette.blue} stopOpacity="0.01" />
                            </LinearGradient>
                          </Defs>

                          {[0, 0.5, 1].map((frac, idx) => {
                            const gy = padT + plotH - frac * plotH;
                            return (
                              <Line
                                key={idx}
                                x1={padL}
                                y1={gy}
                                x2={chartW - padR}
                                y2={gy}
                                stroke={palette.border}
                                strokeWidth={1}
                              />
                            );
                          })}

                          {areaPath ? (
                            <Path d={areaPath} fill="url(#salesFill)" />
                          ) : null}

                          {linePath ? (
                            <Path
                              d={linePath}
                              fill="none"
                              stroke={palette.blue}
                              strokeWidth={2.5}
                            />
                          ) : null}

                          {coords.map((pt, idx) => (
                            <Circle
                              key={idx}
                              cx={pt.x}
                              cy={pt.y}
                              r={4}
                              fill={palette.blue}
                            />
                          ))}
                        </Svg>

                        <View
                          style={[
                            styles.xAxisLabels,
                            { width: chartW, paddingLeft: padL, paddingRight: padR },
                          ]}
                        >
                          {chartPoints.labels.map((lbl) => (
                            <Text
                              key={lbl}
                              style={[styles.axisText, { color: palette.muted }]}
                            >
                              {lbl}
                            </Text>
                          ))}
                        </View>
                      </View>
                    </ScrollView>
                  </View>

                  {/* Alerts Side Card */}
                  <View
                    style={[
                      styles.alertsCard,
                      { backgroundColor: palette.card, borderColor: palette.border },
                    ]}
                  >
                    <View style={styles.inlineRow}>
                      <Bell size={18} color={palette.text} />
                      <Text style={[styles.sectionCardTitle, { color: palette.text }]}>
                        {t('Alerts', 'अलर्ट')}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.alertItem,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                      onPress={() => setActiveTab('inventory')}
                    >
                      <View
                        style={[
                          styles.alertBadgeCircle,
                          { backgroundColor: palette.red },
                        ]}
                      >
                        <Text style={styles.alertExclam}>!</Text>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.alertTitle, { color: palette.text }]}>
                          {t('Low Stock', 'कम स्टॉक')}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[styles.alertSub, { color: palette.muted }]}
                        >
                          {lowStockItems[0]
                            ? `${lowStockItems[0].name} (${lowStockItems[0].currentStock} ${lowStockItems[0].unit} left)`
                            : `${lowStockCount} ${t('items low', 'आइटम कम')}`}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={palette.muted} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.alertItem,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                      onPress={() => setActiveTab('ledger')}
                    >
                      <View
                        style={[
                          styles.alertBadgeCircle,
                          { backgroundColor: palette.orange },
                        ]}
                      >
                        <Text style={styles.alertExclam}>!</Text>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.alertTitle, { color: palette.text }]}>
                          {t('Pending Payment', 'बकाया भुगतान')}
                        </Text>
                        <Text style={[styles.alertSub, { color: palette.muted }]}>
                          {formatINR(totalPendingOutPaise)}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={palette.muted} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.alertItem,
                        { backgroundColor: palette.cardSub, borderColor: palette.border },
                      ]}
                      onPress={() => setActiveTab('records')}
                    >
                      <ShieldCheck size={18} color={palette.green} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.alertTitle, { color: palette.text }]}>
                          {t('Warranty & Bills', 'वारंटी व बिल')}
                        </Text>
                        <Text style={[styles.alertSub, { color: palette.muted }]}>
                          {bills.length} {t('recorded invoices', 'दर्ज बिल')}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={palette.muted} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 4 Bottom Quick Action Boxes */}
                <View style={styles.quickBottomGrid}>
                  <TouchableOpacity
                    style={[
                      styles.quickTile,
                      {
                        backgroundColor: palette.blueTint,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('billing')}
                  >
                    <Receipt size={24} color={palette.blue} />
                    <Text style={[styles.quickTileText, { color: palette.text }]}>
                      {t('New Bill', 'नया बिल')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.quickTile,
                      {
                        backgroundColor: palette.greenTint,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('inventory')}
                  >
                    <Package size={24} color={palette.green} />
                    <Text style={[styles.quickTileText, { color: palette.text }]}>
                      {t('Add Product', 'सामान जोड़ें')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.quickTile,
                      {
                        backgroundColor: palette.purpleTint,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('ledger')}
                  >
                    <ShoppingCart size={24} color={palette.purple} />
                    <Text style={[styles.quickTileText, { color: palette.text }]}>
                      {t('Purchase', 'खरीद')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.quickTile,
                      {
                        backgroundColor: palette.orangeTint,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => setActiveTab('analysis')}
                  >
                    <FileText size={24} color={palette.orange} />
                    <Text style={[styles.quickTileText, { color: palette.text }]}>
                      {t('View Reports', 'रिपोर्ट देखें')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* 2. BILLING & DIGITAL RECEIPT */}
            {activeTab === 'billing' && (
              <View style={{ gap: 18 }}>
                <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <View style={styles.boxTopBar}>
                    <View style={styles.inlineRow}>
                      <Search size={17} color={palette.blue} />
                      <Text style={[styles.boxTitle, { color: palette.text }]}>
                        {t('Search & Select Product', 'सामान खोजें व चुनें')} ({filteredCatalog.length})
                      </Text>
                    </View>
                    <View style={styles.wrapRow}>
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
                              styles.chipBtn,
                              {
                                backgroundColor: active ? palette.blue : palette.cardSub,
                                borderColor: active ? palette.blue : palette.border,
                              },
                            ]}
                            onPress={() => setBillingCat(c.id)}
                          >
                            <Text style={{ color: active ? '#FFFFFF' : palette.text, fontSize: 11.5, fontWeight: '700' }}>
                              {t(c.en, c.hi)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={[styles.searchBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                    <Search size={15} color={palette.muted} />
                    <TextInput
                      style={[styles.searchInput, { color: palette.text }]}
                      placeholder={t('Search item by name, brand or quality...', 'नाम, ब्रांड या क्वालिटी से सामान खोजें...')}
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

                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
                    {filteredCatalog.map((it) => {
                      const sel = it.id === selectedProdId;
                      const stColor =
                        it.currentStock === 0
                          ? palette.red
                          : it.currentStock <= 5
                          ? palette.orange
                          : palette.green;

                      return (
                        <TouchableOpacity
                          key={it.id}
                          style={[
                            styles.pickerCard,
                            {
                              backgroundColor: palette.cardSub,
                              borderColor: sel ? palette.blue : palette.border,
                            },
                          ]}
                          onPress={() => setSelectedProdId(it.id)}
                        >
                          <Image
                            source={{ uri: it.imageUri || getAutoProductPhoto(it.name, it.category) }}
                            style={styles.pickerThumb}
                            resizeMode="cover"
                          />
                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={styles.spaceBetween}>
                              <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>
                                {it.brand}
                              </Text>
                              {sel && <CheckCircle2 size={14} color={palette.blue} />}
                            </View>
                            <Text numberOfLines={1} style={[styles.itemBold, { color: palette.text }]}>
                              {it.name}
                            </Text>
                            <Text style={{ color: palette.blue, fontSize: 13.5, fontWeight: '800' }}>
                              ₹{it.sellPricePaise / 100}
                            </Text>
                            <Text style={{ color: stColor, fontSize: 11, fontWeight: '800' }}>
                              {t('Stock:', 'स्टॉक:')} {it.currentStock} {it.unit}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.twoCol}>
                  <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      {t('Sale & Invoice Entry', 'बिक्री व बिल एंट्री')}
                    </Text>

                    {activeProd && (
                      <View style={[styles.selectedBanner, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                        <Image
                          source={{ uri: activeProd.imageUri || getAutoProductPhoto(activeProd.name, activeProd.category) }}
                          style={styles.bannerPhoto}
                          resizeMode="cover"
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>
                            {activeProd.brand} • {activeProd.category.toUpperCase()}
                          </Text>
                          <Text style={[styles.itemBold, { color: palette.text }]}>
                            {activeProd.name}
                          </Text>
                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {t('Quality:', 'क्वालिटी:')} {activeProd.quality} • {t('Stock:', 'स्टॉक:')}{' '}
                            <Text
                              style={{
                                color:
                                  activeProd.currentStock === 0
                                    ? palette.red
                                    : activeProd.currentStock <= 5
                                    ? palette.orange
                                    : palette.green,
                                fontWeight: '800',
                              }}
                            >
                              {activeProd.currentStock} {activeProd.unit}
                            </Text>
                          </Text>
                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {t('Brought:', 'आया:')} {activeProd.broughtDateLabel} • {t('Base Rate:', 'तय रेट:')} ₹{baseRateRupees}
                          </Text>
                        </View>
                      </View>
                    )}

                    <View style={styles.wrapRow}>
                      <View style={{ flex: 1, minWidth: 145, gap: 4 }}>
                        <Text style={[styles.fieldLabel, { color: palette.muted }]}>
                          {t('Bill Date (Default Today)', 'तारीख (आज डिफ़ॉल्ट)')}
                        </Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                          value={billDate}
                          onChangeText={setBillDate}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor={palette.muted}
                        />
                      </View>

                      <View style={{ gap: 4 }}>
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
                                  styles.modeChip,
                                  {
                                    backgroundColor: active ? palette.blue : palette.cardSub,
                                    borderColor: active ? palette.blue : palette.border,
                                  },
                                ]}
                                onPress={() => setPaymentMode(m)}
                              >
                                <Text style={{ color: active ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '800' }}>
                                  {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    </View>

                    <View style={styles.wrapRow}>
                      <TextInput
                        style={[styles.input, { flex: 1.2, minWidth: 165, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Customer Name', 'ग्राहक का नाम')}
                        placeholderTextColor={palette.muted}
                        value={custName}
                        onChangeText={setCustName}
                      />
                      <TextInput
                        style={[styles.input, { flex: 1, minWidth: 150, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('WhatsApp Number', 'व्हाट्सएप नंबर')}
                        placeholderTextColor={palette.muted}
                        value={custPhone}
                        onChangeText={setCustPhone}
                      />
                    </View>

                    <View style={styles.wrapRow}>
                      <View style={{ width: 85, gap: 4 }}>
                        <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Qty', 'मात्रा')}</Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                          keyboardType="numeric"
                          value={billQty}
                          onChangeText={setBillQty}
                        />
                      </View>

                      <View style={{ flex: 1, minWidth: 130, gap: 4 }}>
                        <Text style={[styles.fieldLabel, { color: palette.orange }]}>
                          {t('Rate ₹ (Negotiable)', 'रेट ₹ (मोलभाव)')}
                        </Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.orange, color: palette.text }]}
                          keyboardType="numeric"
                          value={billRate}
                          onChangeText={setBillRate}
                        />
                      </View>

                      <View style={{ flex: 1, minWidth: 120, gap: 4 }}>
                        <Text style={[styles.fieldLabel, { color: palette.muted }]}>
                          {t('Paid ₹', 'जमा राशि ₹')}
                        </Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                          keyboardType="numeric"
                          value={paidInput}
                          onChangeText={setPaidInput}
                        />
                      </View>

                      <View style={{ width: 110, gap: 4 }}>
                        <Text style={[styles.fieldLabel, { color: palette.muted }]}>
                          {t('Warranty (Mo)', 'वारंटी (महीने)')}
                        </Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                          keyboardType="numeric"
                          value={billWarranty}
                          onChangeText={setBillWarranty}
                        />
                      </View>
                    </View>

                    <View style={[styles.calcBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {rateDiff !== 0 ? (
                          <Text style={{ color: palette.orange, fontWeight: '800' }}>
                            {t('Rate Diff:', 'रेट अंतर:')} {rateDiff > 0 ? '+' : ''}₹{rateDiff}
                          </Text>
                        ) : (
                          t('Standard Rate', 'तय रेट')
                        )}{' '}
                        • {t('Due:', 'बकाया:')}{' '}
                        <Text style={{ color: dueRupees > 0 ? palette.red : palette.green, fontWeight: '800' }}>
                          ₹{dueRupees}
                        </Text>
                      </Text>
                      <Text style={{ color: palette.blue, fontSize: 15, fontWeight: '800' }}>
                        {t('Total:', 'कुल:')} {formatINR(liveTotalPaise)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                      onPress={handleConfirmSale}
                    >
                      <Text style={styles.primaryBtnText}>
                        {t('Confirm Sale & Update Stock + Earnings', 'बिक्री कन्फर्म करें')}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={styles.spaceBetween}>
                      <View>
                        <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>
                          {t('DIGITAL RECEIPT (PDF & WHATSAPP)', 'डिजिटल रसीद')}
                        </Text>
                        <Text style={[styles.boxTitle, { color: palette.text }]}>
                          {currentReceipt ? currentReceipt.billNo : shopHeaderName}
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

                    <View style={[styles.receiptBox, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                      {currentReceipt ? (
                        <>
                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {shopHeaderName} • {shopPhone} • {currentReceipt.purchasedDateLabel}
                          </Text>
                          <Text style={[styles.itemBold, { color: palette.text }]}>
                            {t('Customer:', 'ग्राहक:')} {currentReceipt.customerName}
                            {currentReceipt.customerPhone ? ` (${currentReceipt.customerPhone})` : ''}
                          </Text>
                          <View style={[styles.receiptItemRow, { borderColor: palette.border }]}>
                            <Image
                              source={{ uri: currentReceipt.imageUri || getAutoProductPhoto(currentReceipt.productName, currentReceipt.category) }}
                              style={styles.receiptPhoto}
                              resizeMode="cover"
                            />
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={[styles.itemBold, { color: palette.text }]}>
                                {currentReceipt.productName}
                              </Text>
                              <Text style={[styles.metaSmall, { color: palette.muted }]}>
                                {currentReceipt.brand} • {currentReceipt.quality} • {currentReceipt.paymentMode}
                              </Text>
                              <Text style={{ color: palette.blue, fontSize: 14, fontWeight: '800' }}>
                                {currentReceipt.qty} × {formatINR(currentReceipt.sellRatePaise)} = {formatINR(currentReceipt.totalPaise)}
                              </Text>
                            </View>
                          </View>
                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {currentReceipt.warrantyMonths > 0
                              ? `${t('Warranty:', 'वारंटी:')} ${currentReceipt.warrantyMonths} ${t('Months', 'महीने')} • ${t('Expires:', 'समाप्त:')} ${currentReceipt.warrantyExpiryLabel}`
                              : t('No Warranty', 'कोई वारंटी नहीं')}
                          </Text>
                        </>
                      ) : null}
                    </View>

                    {currentReceipt && (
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
                    )}

                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      {t('Recent Bills', 'हाल के बिल')}
                    </Text>

                    {bills.slice(0, 3).map((b) => {
                      const hasW = b.warrantyMonths > 0;
                      const exp = isWarrantyExpired(b);
                      const wCol = exp ? palette.red : palette.green;

                      return (
                        <TouchableOpacity
                          key={b.id}
                          style={[
                            styles.miniBill,
                            {
                              backgroundColor: palette.cardSub,
                              borderColor: selectedBill?.id === b.id ? palette.blue : palette.border,
                            },
                          ]}
                          onPress={() => setSelectedBill(b)}
                        >
                          <View style={styles.spaceBetween}>
                            <Text style={[styles.itemBold, { color: palette.text }]}>
                              {b.billNo} • {b.customerName} ({b.paymentMode})
                            </Text>
                            {hasW && (
                              <View style={[styles.pill, { borderColor: wCol, backgroundColor: palette.card }]}>
                                <Text style={{ color: wCol, fontSize: 10.5, fontWeight: '800' }}>
                                  {exp ? t('Warranty Completed', 'वारंटी समाप्त') : t('Warranty Active', 'वारंटी चालू')}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {b.productName} × {b.qty} — {formatINR(b.totalPaise)} • {b.purchasedDateLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}

            {/* 3. INVENTORY & STOCK BOXES */}
            {activeTab === 'inventory' && (
              <View style={{ gap: 18 }}>
                <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <View style={styles.inlineRow}>
                    <Plus size={17} color={palette.blue} />
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      {t('Add Product to Inventory', 'इन्वेंट्री में नया सामान जोड़ें')}
                    </Text>
                  </View>

                  <View style={styles.wrapRow}>
                    <Image
                      source={{ uri: newPhotoUri || getAutoProductPhoto(newName, newCategory) }}
                      style={styles.uploadPreview}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1, gap: 8 }}>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {isWebDesktop
                          ? t('Photo auto-matches by item name/category, or upload from PC.', 'नाम/कैटेगरी से फ़ोटो अपने आप आती है या PC से चुनें।')
                          : t('Photo auto-matches by item name, or click with camera / pick from gallery.', 'नाम से फ़ोटो आती है या कैमरे / गैलरी से लें।')}
                      </Text>
                      <View style={styles.wrapRow}>
                        {isWebDesktop ? (
                          <TouchableOpacity
                            style={[styles.smallPrimary, { backgroundColor: palette.blue }]}
                            onPress={handleDesktopFile}
                          >
                            <Upload size={14} color="#FFFFFF" />
                            <Text style={styles.primaryBtnText}>{t('Upload from PC', 'PC से फ़ाइल चुनें')}</Text>
                          </TouchableOpacity>
                        ) : (
                          <>
                            <TouchableOpacity
                              style={[styles.smallPrimary, { backgroundColor: palette.green }]}
                              onPress={handleCamera}
                            >
                              <Camera size={14} color="#FFFFFF" />
                              <Text style={styles.primaryBtnText}>{t('Camera', 'कैमरा')}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.outlineAction, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                              onPress={handleGallery}
                            >
                              <ImageIcon size={14} color={palette.text} />
                              <Text style={{ color: palette.text, fontSize: 12, fontWeight: '700' }}>
                                {t('Gallery', 'गैलरी')}
                              </Text>
                            </TouchableOpacity>
                          </>
                        )}
                      </View>
                    </View>
                  </View>

                  <View style={styles.wrapRow}>
                    <TextInput
                      style={[styles.input, { width: 225, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Product Name', 'प्रोडक्ट का नाम')}
                      placeholderTextColor={palette.muted}
                      value={newName}
                      onChangeText={(txt) => {
                        setNewName(txt);
                        setManualPhoto(false);
                      }}
                    />
                    <TextInput
                      style={[styles.input, { width: 165, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Brand Name', 'ब्रांड नाम')}
                      placeholderTextColor={palette.muted}
                      value={newBrand}
                      onChangeText={setNewBrand}
                    />
                    <TextInput
                      style={[styles.input, { width: 210, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Quality / Grade', 'क्वालिटी / ग्रेड')}
                      placeholderTextColor={palette.muted}
                      value={newQuality}
                      onChangeText={setNewQuality}
                    />
                  </View>

                  <View style={styles.wrapRow}>
                    {(
                      [
                        { id: 'wiring', en: 'Wiring', hi: 'वायरिंग' },
                        { id: 'lighting', en: 'Lighting', hi: 'लाइटिंग' },
                        { id: 'appliances', en: 'Appliances', hi: 'उपकरण' },
                        { id: 'other', en: 'Other', hi: 'अन्य' },
                      ] as const
                    ).map((c) => {
                      const active = newCategory === c.id;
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
                          onPress={() => {
                            setNewCategory(c.id);
                            setManualPhoto(false);
                          }}
                        >
                          <Text style={{ color: active ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '700' }}>
                            {t(c.en, c.hi)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.wrapRow}>
                    <TextInput
                      style={[styles.input, { width: 140, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Cost ₹', 'खरीद ₹')}
                      placeholderTextColor={palette.muted}
                      keyboardType="numeric"
                      value={newCost}
                      onChangeText={setNewCost}
                    />
                    <TextInput
                      style={[styles.input, { width: 140, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Sell ₹', 'बिक्री ₹')}
                      placeholderTextColor={palette.muted}
                      keyboardType="numeric"
                      value={newSell}
                      onChangeText={setNewSell}
                    />
                    <TextInput
                      style={[styles.input, { width: 120, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Stock', 'स्टॉक')}
                      placeholderTextColor={palette.muted}
                      keyboardType="numeric"
                      value={newStock}
                      onChangeText={setNewStock}
                    />
                    <TextInput
                      style={[styles.input, { width: 105, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Unit', 'यूनिट')}
                      placeholderTextColor={palette.muted}
                      value={newUnit}
                      onChangeText={setNewUnit}
                    />
                    <TextInput
                      style={[styles.input, { width: 130, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Warranty Mo', 'वारंटी (महीने)')}
                      placeholderTextColor={palette.muted}
                      keyboardType="numeric"
                      value={newWarranty}
                      onChangeText={setNewWarranty}
                    />
                    <TouchableOpacity
                      style={[styles.smallPrimary, { backgroundColor: palette.blue }]}
                      onPress={handleAddProduct}
                    >
                      <Text style={styles.primaryBtnText}>{t('Save Item', 'सामान सेव करें')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <View style={styles.boxTopBar}>
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      {t('Current Stock Boxes', 'वर्तमान स्टॉक बॉक्स')} ({visibleStockItems.length})
                    </Text>
                    <View style={styles.wrapRow}>
                      {(
                        [
                          { id: 'all', en: 'All', hi: 'सभी' },
                          { id: 'wiring', en: 'Wiring', hi: 'वायरिंग' },
                          { id: 'lighting', en: 'Lighting', hi: 'लाइटिंग' },
                          { id: 'appliances', en: 'Appliances', hi: 'उपकरण' },
                          { id: 'other', en: 'Other', hi: 'अन्य' },
                        ] as const
                      ).map((c) => {
                        const active = stockFilterCat === c.id;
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
                            onPress={() => setStockFilterCat(c.id)}
                          >
                            <Text style={{ color: active ? '#FFFFFF' : palette.text, fontSize: 11.5, fontWeight: '700' }}>
                              {t(c.en, c.hi)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.stockBoxesWrap}>
                    {visibleStockItems.map((it) => {
                      const sColor =
                        it.currentStock === 0
                          ? palette.red
                          : it.currentStock <= 5
                          ? palette.orange
                          : palette.green;
                      const sLabel =
                        it.currentStock === 0
                          ? t('Out of Stock', 'स्टॉक समाप्त')
                          : it.currentStock <= 5
                          ? t('Low Stock', 'कम स्टॉक')
                          : t('In Stock', 'उपलब्ध');

                      return (
                        <View
                          key={it.id}
                          style={[styles.stockBoxCard, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                        >
                          <View style={styles.inlineRow}>
                            <Image
                              source={{ uri: it.imageUri || getAutoProductPhoto(it.name, it.category) }}
                              style={styles.stockBoxPhoto}
                              resizeMode="cover"
                            />
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>
                                {it.brand} • {it.category.toUpperCase()}
                              </Text>
                              <Text numberOfLines={1} style={[styles.itemBold, { color: palette.text }]}>
                                {it.name}
                              </Text>
                              <Text style={[styles.metaSmall, { color: palette.muted }]}>{it.quality}</Text>
                            </View>
                          </View>

                          <View style={styles.spaceBetween}>
                            <Text style={{ color: palette.text, fontSize: 14, fontWeight: '800' }}>
                              ₹{it.sellPricePaise / 100}{' '}
                              <Text style={{ color: palette.muted, fontSize: 11, fontWeight: '600' }}>
                                ({t('Cost:', 'खरीद:')} ₹{it.costPricePaise / 100})
                              </Text>
                            </Text>
                            <Text style={{ color: sColor, fontSize: 11.5, fontWeight: '800' }}>
                              {sLabel}: {it.currentStock} {it.unit}
                            </Text>
                          </View>

                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {t('Sold:', 'बिका:')} {it.soldQty} • {t('In:', 'आया:')} {it.stockIn} • {t('Brought:', 'आया:')} {it.broughtDateLabel}
                          </Text>
                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {t('Warranty:', 'वारंटी:')}{' '}
                            {it.warrantyMonths > 0
                              ? `${it.warrantyMonths} ${t('Months', 'महीने')}`
                              : t('None', 'नहीं')}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}

            {/* 4. PURCHASE, EXPENSE & PAYMENT-OUT */}
            {activeTab === 'ledger' && (
              <View style={{ gap: 18 }}>
                <View style={styles.twoCol}>
                  <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={styles.inlineRow}>
                      <ShoppingCart size={17} color={palette.blue} />
                      <Text style={[styles.boxTitle, { color: palette.text }]}>
                        {t('Purchase Stock', 'स्टॉक खरीदें')}
                      </Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
                      {items.slice(0, 12).map((it) => {
                        const sel = it.id === purProdId;
                        return (
                          <TouchableOpacity
                            key={it.id}
                            style={[
                              styles.chipBtn,
                              {
                                backgroundColor: sel ? palette.blue : palette.cardSub,
                                borderColor: sel ? palette.blue : palette.border,
                              },
                            ]}
                            onPress={() => setPurProdId(it.id)}
                          >
                            <Text style={{ color: sel ? '#FFFFFF' : palette.text, fontSize: 11.5, fontWeight: '700' }}>
                              {it.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                    <View style={styles.wrapRow}>
                      <TextInput
                        style={[styles.input, { width: 100, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Qty', 'मात्रा')}
                        placeholderTextColor={palette.muted}
                        keyboardType="numeric"
                        value={purQty}
                        onChangeText={setPurQty}
                      />
                      <TextInput
                        style={[styles.input, { width: 130, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Rate ₹', 'रेट ₹')}
                        placeholderTextColor={palette.muted}
                        keyboardType="numeric"
                        value={purRate}
                        onChangeText={setPurRate}
                      />
                      {(['UPI', 'Cash'] as PaymentMode[]).map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[
                            styles.modeChip,
                            {
                              backgroundColor: purMode === m ? palette.blue : palette.cardSub,
                              borderColor: purMode === m ? palette.blue : palette.border,
                            },
                          ]}
                          onPress={() => setPurMode(m)}
                        >
                          <Text style={{ color: purMode === m ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '800' }}>
                            {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      style={[styles.input, { width: '100%', backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                      placeholder={t('Supplier / Note', 'सप्लायर / नोट')}
                      placeholderTextColor={palette.muted}
                      value={purNote}
                      onChangeText={setPurNote}
                    />
                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                      onPress={() => {
                        const q = Number(purQty);
                        const r = Number(purRate);
                        if (!Number.isFinite(q) || q <= 0 || !Number.isFinite(r) || r <= 0) {
                          Alert.alert(t('Invalid Input', 'गलत जानकारी'));
                          return;
                        }
                        recordPurchase(purProdId, q, r, purMode, purNote);
                        setPurNote('');
                        Alert.alert(t('Purchase Recorded', 'खरीद दर्ज हो गई'));
                      }}
                    >
                      <Text style={styles.primaryBtnText}>{t('Save Purchase', 'खरीद सेव करें')}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={styles.inlineRow}>
                      <Wallet size={17} color={palette.orange} />
                      <Text style={[styles.boxTitle, { color: palette.text }]}>
                        {t('Shop Expense', 'दुकान का खर्च')}
                      </Text>
                    </View>
                    <View style={styles.wrapRow}>
                      <TextInput
                        style={[styles.input, { flex: 1.4, minWidth: 150, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Expense Title', 'खर्च का नाम')}
                        placeholderTextColor={palette.muted}
                        value={expTitle}
                        onChangeText={setExpTitle}
                      />
                      <TextInput
                        style={[styles.input, { width: 120, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Amount ₹', 'राशि ₹')}
                        placeholderTextColor={palette.muted}
                        keyboardType="numeric"
                        value={expAmt}
                        onChangeText={setExpAmt}
                      />
                    </View>
                    <View style={styles.wrapRow}>
                      {(['Cash', 'UPI'] as PaymentMode[]).map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[
                            styles.modeChip,
                            {
                              backgroundColor: expMode === m ? palette.blue : palette.cardSub,
                              borderColor: expMode === m ? palette.blue : palette.border,
                            },
                          ]}
                          onPress={() => setExpMode(m)}
                        >
                          <Text style={{ color: expMode === m ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '800' }}>
                            {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      <TextInput
                        style={[styles.input, { flex: 1, minWidth: 140, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Note', 'नोट')}
                        placeholderTextColor={palette.muted}
                        value={expNote}
                        onChangeText={setExpNote}
                      />
                    </View>
                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: palette.orange }]}
                      onPress={() => {
                        const ok = recordExpense(expTitle, Number(expAmt), expMode, expNote);
                        if (!ok) {
                          Alert.alert(t('Missing Info', 'जानकारी अधूरी है'));
                          return;
                        }
                        setExpTitle('');
                        setExpAmt('');
                        setExpNote('');
                        Alert.alert(t('Expense Recorded', 'खर्च दर्ज हो गया'));
                      }}
                    >
                      <Text style={styles.primaryBtnText}>{t('Add Expense', 'खर्च जोड़ें')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={styles.inlineRow}>
                      <ArrowUpRight size={17} color={palette.red} />
                      <Text style={[styles.boxTitle, { color: palette.text }]}>
                        {t('Payment-Out', 'भुगतान बाहर')}
                      </Text>
                    </View>
                    <View style={styles.wrapRow}>
                      <TextInput
                        style={[styles.input, { flex: 1.4, minWidth: 150, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Party Name', 'पार्टी का नाम')}
                        placeholderTextColor={palette.muted}
                        value={payParty}
                        onChangeText={setPayParty}
                      />
                      <TextInput
                        style={[styles.input, { width: 120, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Amount ₹', 'राशि ₹')}
                        placeholderTextColor={palette.muted}
                        keyboardType="numeric"
                        value={payAmt}
                        onChangeText={setPayAmt}
                      />
                    </View>
                    <View style={styles.wrapRow}>
                      {(['UPI', 'Cash'] as PaymentMode[]).map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[
                            styles.modeChip,
                            {
                              backgroundColor: payMode === m ? palette.blue : palette.cardSub,
                              borderColor: payMode === m ? palette.blue : palette.border,
                            },
                          ]}
                          onPress={() => setPayMode(m)}
                        >
                          <Text style={{ color: payMode === m ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '800' }}>
                            {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      <TextInput
                        style={[styles.input, { flex: 1, minWidth: 140, backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        placeholder={t('Note', 'नोट')}
                        placeholderTextColor={palette.muted}
                        value={payNote}
                        onChangeText={setPayNote}
                      />
                    </View>
                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                      onPress={() => {
                        const ok = recordPaymentOut(payParty, Number(payAmt), payMode, payNote);
                        if (!ok) {
                          Alert.alert(t('Missing Info', 'जानकारी अधूरी है'));
                          return;
                        }
                        setPayParty('');
                        setPayAmt('');
                        setPayNote('');
                        Alert.alert(t('Payment-Out Recorded', 'भुगतान दर्ज हो गया'));
                      }}
                    >
                      <Text style={styles.primaryBtnText}>{t('Record Payment-Out', 'भुगतान दर्ज करें')}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <Text style={[styles.boxTitle, { color: palette.text }]}>
                      {t('Recent Ledger Entries', 'हाल की एंट्री')} ({transactions.length})
                    </Text>
                    {transactions.length === 0 ? (
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {t('No ledger entries yet.', 'अभी कोई एंट्री नहीं है।')}
                      </Text>
                    ) : (
                      transactions.slice(0, 5).map((tx) => {
                        const txColor =
                          tx.type === 'expense'
                            ? palette.orange
                            : tx.type === 'payment_out'
                            ? palette.red
                            : palette.blue;

                        return (
                          <View key={tx.id} style={[styles.miniBill, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                            <View style={styles.spaceBetween}>
                              <Text style={[styles.itemBold, { color: palette.text }]}>{tx.productName}</Text>
                              <Text style={{ color: txColor, fontSize: 13.5, fontWeight: '800' }}>
                                {formatINR(tx.totalPaise)}
                              </Text>
                            </View>
                            <Text style={[styles.metaSmall, { color: palette.muted }]}>
                              {tx.type.toUpperCase()} • {tx.dateLabel}
                              {tx.paymentMode ? ` • ${tx.paymentMode}` : ''}
                              {tx.note ? ` • ${tx.note}` : ''}
                            </Text>
                          </View>
                        );
                      })
                    )}
                  </View>
                </View>
              </View>
            )}

            {/* 5. EARNINGS */}
            {activeTab === 'analysis' && (
              <View style={{ gap: 18 }}>
                <View style={styles.wrapRow}>
                  {(
                    [
                      { id: 'today', en: 'Today', hi: 'आज' },
                      { id: 'weekly', en: 'Weekly', hi: 'साप्ताहिक' },
                      { id: 'monthly', en: 'Monthly', hi: 'मासिक' },
                      { id: 'yearly', en: 'Yearly', hi: 'वार्षिक' },
                    ] as { id: SummaryPeriod; en: string; hi: string }[]
                  ).map((p) => {
                    const active = earningPeriod === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[
                          styles.chipBtn,
                          {
                            backgroundColor: active ? palette.blue : palette.card,
                            borderColor: active ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => setEarningPeriod(p.id)}
                      >
                        <Text style={{ color: active ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '700' }}>
                          {t(p.en, p.hi)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.kpiRow}>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>{t('Today Sale', 'आज की बिक्री')}</Text>
                      <Text style={[styles.kpiVal, { color: palette.blue }]}>{formatINR(todaySummary.totalSalesPaise)}</Text>
                    </View>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>{t('Weekly Sale', 'साप्ताहिक बिक्री')}</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{formatINR(weeklySummary.totalSalesPaise)}</Text>
                    </View>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>{t('Monthly Sale', 'मासिक बिक्री')}</Text>
                      <Text style={[styles.kpiVal, { color: palette.green }]}>{formatINR(monthlySummary.totalSalesPaise)}</Text>
                    </View>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>{t('Yearly Sale', 'वार्षिक बिक्री')}</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{formatINR(yearlySummary.totalSalesPaise)}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.kpiRow}>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>{t('Selected Period Sale', 'चुनी अवधि बिक्री')}</Text>
                      <Text style={[styles.kpiVal, { color: palette.blue }]}>{formatINR(activeEarningSummary.totalSalesPaise)}</Text>
                    </View>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>{t('Expenses', 'खर्च')}</Text>
                      <Text style={[styles.kpiVal, { color: palette.orange }]}>{formatINR(activeEarningSummary.totalExpensePaise)}</Text>
                    </View>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>
                        {activeEarningSummary.netProfitLossPaise < 0 ? t('Net Loss', 'शुद्ध नुकसान') : t('Net Profit', 'शुद्ध मुनाफा')}
                      </Text>
                      <Text
                        style={[
                          styles.kpiVal,
                          { color: activeEarningSummary.netProfitLossPaise < 0 ? palette.red : palette.green },
                        ]}
                      >
                        {formatINR(Math.abs(activeEarningSummary.netProfitLossPaise))}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.kpiLabel, { color: palette.muted }]}>{t('Sold Units', 'बिके नग')}</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{activeEarningSummary.totalSoldUnits}</Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.boxTitle, { color: palette.text }]}>
                    {t('Product Sales & Earnings Boxes', 'प्रोडक्ट बिक्री व कमाई बॉक्स')}
                  </Text>
                  <View style={styles.stockBoxesWrap}>
                    {productBreakdown.map((prod) => (
                      <View
                        key={prod.productId}
                        style={[styles.stockBoxCard, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                      >
                        <View style={styles.inlineRow}>
                          <Image
                            source={{ uri: prod.imageUri }}
                            style={styles.stockBoxPhoto}
                            resizeMode="cover"
                          />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>{prod.brand}</Text>
                            <Text numberOfLines={1} style={[styles.itemBold, { color: palette.text }]}>{prod.productName}</Text>
                            <Text style={[styles.metaSmall, { color: palette.muted }]}>
                              {t('Stock Left:', 'बचा स्टॉक:')} {prod.currentStock}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.spaceBetween}>
                          <View>
                            <Text style={[styles.metaSmall, { color: palette.muted }]}>{t('Sold', 'बिका')}</Text>
                            <Text style={{ color: palette.text, fontSize: 15, fontWeight: '800' }}>{prod.soldQty}</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[styles.metaSmall, { color: palette.muted }]}>{t('Earned', 'बने पैसे')}</Text>
                            <Text style={{ color: palette.green, fontSize: 15, fontWeight: '800' }}>
                              {formatINR(prod.earnedPaise)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {/* 6. REPAIRS */}
            {activeTab === 'repairs' && (
              <View style={styles.twoCol}>
                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.boxTitle, { color: palette.text }]}>
                    {t('Pending Requests', 'पेंडिंग रिक्वेस्ट')} ({pendingRequests.length})
                  </Text>
                  {pendingRequests.map((r) => (
                    <View key={r.id} style={[styles.miniBill, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                      <Text style={[styles.itemBold, { color: palette.text }]}>
                        {r.token} • {r.customerName}
                      </Text>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {r.itemType} • {r.phone}
                      </Text>
                      {r.photoUri ? <Image source={{ uri: r.photoUri }} style={styles.repairImg} /> : null}
                      <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: palette.blue }]} onPress={() => acceptRequest(r.id)}>
                        <Check size={14} color="#FFFFFF" />
                        <Text style={styles.primaryBtnText}>{t('Accept', 'स्वीकारें')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>

                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.boxTitle, { color: palette.text }]}>
                    {t('Accepted Repairs', 'स्वीकृत रिपेयर')} ({acceptedRequests.length})
                  </Text>
                  {acceptedRequests.map((r) => (
                    <View key={r.id} style={[styles.miniBill, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                      <Text style={[styles.itemBold, { color: palette.text }]}>
                        {r.token} • {r.customerName}
                      </Text>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {r.itemType} • {r.phone}
                      </Text>
                      {r.photoUri ? <Image source={{ uri: r.photoUri }} style={styles.repairImg} /> : null}
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* 7. WARRANTY & BILLS DATABASE */}
            {activeTab === 'records' && (
              <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={[styles.boxTitle, { color: palette.text }]}>
                  {t('Bills & Warranty Records', 'बिल व वारंटी रिकॉर्ड')} ({bills.length})
                </Text>
                {bills.map((b) => {
                  const hasW = b.warrantyMonths > 0;
                  const exp = isWarrantyExpired(b);
                  const wCol = exp ? palette.red : palette.green;
                  const wLabel = exp
                    ? t('Warranty Completed', 'वारंटी समाप्त')
                    : t('Warranty Active', 'वारंटी चालू');

                  return (
                    <View key={b.id} style={[styles.miniBill, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                      <View style={styles.spaceBetween}>
                        <Text style={[styles.itemBold, { color: palette.text }]}>
                          {b.billNo} • {b.customerName} {b.customerPhone ? `(${b.customerPhone})` : ''} — {b.paymentMode}
                        </Text>
                        {hasW && (
                          <View style={[styles.pill, { borderColor: wCol, backgroundColor: palette.card }]}>
                            <Text style={{ color: wCol, fontSize: 11, fontWeight: '800' }}>{wLabel}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.metaSmall, { color: palette.text }]}>
                        {b.brand} • {b.productName} × {b.qty} — {formatINR(b.totalPaise)}
                      </Text>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {t('Quality:', 'क्वालिटी:')} {b.quality} • {t('Date:', 'तारीख:')} {b.purchasedDateLabel}
                        {hasW ? ` • ${t('Expires:', 'समाप्त:')} ${b.warrantyExpiryLabel}` : ''}
                      </Text>
                      <View style={styles.wrapRow}>
                        <TouchableOpacity
                          style={[styles.outlineAction, { backgroundColor: palette.card, borderColor: palette.border }]}
                          onPress={() => openReceiptPdfOrPrint(b, wLabel)}
                        >
                          <FileText size={14} color={palette.text} />
                          <Text style={{ color: palette.text, fontSize: 11.5, fontWeight: '700' }}>
                            {t('PDF / Print', 'PDF / प्रिंट')}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.waAction, { backgroundColor: palette.green }]}
                          onPress={() => sendReceiptToCustomerWhatsApp(b, wLabel)}
                        >
                          <MessageCircle size={14} color="#FFFFFF" />
                          <Text style={styles.primaryBtnText}>{t('WhatsApp', 'व्हाट्सएप')}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* 8. SETTINGS PAGE */}
            {activeTab === 'settings' && (
              <View style={styles.twoCol}>
                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.boxTitle, { color: palette.text }]}>
                    {t('Receipt & Shop Details', 'रसीद व दुकान विवरण')}
                  </Text>

                  <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Receipt Header Name', 'रसीद हेडर नाम')}</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                    value={shopHeaderName}
                    onChangeText={setShopHeaderName}
                  />

                  <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Contact Number', 'संपर्क नंबर')}</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                    value={shopPhone}
                    onChangeText={setShopPhone}
                  />

                  <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Location / Address', 'पता')}</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                    value={shopAddress}
                    onChangeText={setShopAddress}
                  />
                </View>

                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.boxTitle, { color: palette.text }]}>
                    {t('Billing & WhatsApp Preferences', 'बिलिंग व व्हाट्सएप सेटिंग्स')}
                  </Text>

                  <View style={styles.wrapRow}>
                    <View style={{ flex: 1, minWidth: 140, gap: 4 }}>
                      <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Bill Prefix', 'बिल प्रीफिक्स')}</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        value={billPrefix}
                        onChangeText={setBillPrefix}
                      />
                    </View>
                    <View style={{ width: 150, gap: 4 }}>
                      <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Default Warranty (Mo)', 'डिफ़ॉल्ट वारंटी (महीने)')}</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        keyboardType="numeric"
                        value={defaultWarrantyMonths}
                        onChangeText={(v) => {
                          setDefaultWarrantyMonths(v);
                          setBillWarranty(v);
                        }}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.toggleRowBox,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor: autoWhatsappPrompt ? palette.green : palette.border,
                      },
                    ]}
                    onPress={() => setAutoWhatsappPrompt((prev) => !prev)}
                  >
                    <Text style={[styles.itemBold, { color: palette.text }]}>
                      {t('Prompt WhatsApp Receipt After Sale', 'बिक्री के बाद व्हाट्सएप रसीद पूछें')}
                    </Text>
                    <Text
                      style={{
                        color: autoWhatsappPrompt ? palette.green : palette.muted,
                        fontSize: 12,
                        fontWeight: '800',
                      }}
                    >
                      {autoWhatsappPrompt ? t('ON', 'चालू') : t('OFF', 'बंद')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                    onPress={() =>
                      Alert.alert(
                        t('Settings Saved', 'सेटिंग्स सेव हो गईं'),
                        t('Receipt and billing preferences updated.', 'रसीद और बिलिंग सेटिंग्स अपडेट हो गईं।')
                      )
                    }
                  >
                    <Text style={styles.primaryBtnText}>{t('Save Settings', 'सेटिंग्स सेव करें')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Animated.View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  shell: { flex: 1, flexDirection: 'row' },
  sidebar: {
    width: 248,
    borderRightWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 14,
    justifyContent: 'space-between',
    gap: 12,
  },
  sideTop: { paddingHorizontal: 4 },
  brandBlock: { gap: 4 },
  monogramText: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  brandNameSide: { fontSize: 13.5, fontWeight: '700' },
  navScroll: { flex: 1 },
  navStack: { gap: 5 },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  navLabel: { fontSize: 13, fontWeight: '700' },
  sideBottom: { gap: 8, paddingTop: 10, borderTopWidth: 1 },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  addrText: { flex: 1, fontSize: 11, fontWeight: '500' },
  utilGrid: { flexDirection: 'row', gap: 8 },
  miniUtilBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  miniUtilLabel: { fontSize: 11.5, fontWeight: '700' },
  mainScroll: { flex: 1 },
  mainContent: { padding: 26, paddingBottom: 44, gap: 18 },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  pageTitle: { fontSize: 28, fontWeight: '800' },
  pageSub: { fontSize: 13.5, fontWeight: '500', marginTop: 2 },
  headerControls: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  datePillText: { fontSize: 12, fontWeight: '700' },
  shopStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  adminPillText: { fontSize: 12.5, fontWeight: '700' },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kpiBox: {
    flex: 1,
    minWidth: 210,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  kpiSquareIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: { fontSize: 12, fontWeight: '600' },
  kpiVal: { fontSize: 22, fontWeight: '800' },
  dashMidRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' },
  chartCard: {
    flex: 1.75,
    minWidth: 420,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  alertsCard: {
    flex: 1,
    minWidth: 290,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  sectionCardTitle: { fontSize: 16, fontWeight: '700' },
  rangeChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  xAxisLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  axisText: { fontSize: 11, fontWeight: '600' },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  alertBadgeCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertExclam: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  alertTitle: { fontSize: 13, fontWeight: '700' },
  alertSub: { fontSize: 11.5, fontWeight: '500' },
  quickBottomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  quickTile: {
    flex: 1,
    minWidth: 185,
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickTileText: { fontSize: 14, fontWeight: '700' },
  boxCard: { padding: 20, borderRadius: 16, borderWidth: 1, gap: 14 },
  boxTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  boxTitle: { fontSize: 16, fontWeight: '700' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chipBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 13.5, fontWeight: '600', height: '100%' },
  pickerRow: { gap: 10, paddingVertical: 2 },
  pickerCard: {
    width: 250,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  pickerThumb: { width: 56, height: 56, borderRadius: 12, backgroundColor: '#111C2E' },
  spaceBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemBold: { fontSize: 14, fontWeight: '700' },
  metaSmall: { fontSize: 12, fontWeight: '500' },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' },
  colCard: { flex: 1, minWidth: 420, padding: 20, borderRadius: 16, borderWidth: 1, gap: 12 },
  selectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerPhoto: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#111C2E' },
  fieldLabel: { fontSize: 12, fontWeight: '700' },
  input: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  modeChip: {
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  primaryBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  smallPrimary: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  receiptBox: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  receiptItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  receiptPhoto: { width: 52, height: 52, borderRadius: 12, backgroundColor: '#111C2E' },
  outlineAction: {
    flex: 1,
    minWidth: 120,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  waAction: {
    flex: 1.3,
    minWidth: 145,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  miniBill: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  uploadPreview: { width: 78, height: 78, borderRadius: 12, backgroundColor: '#111C2E' },
  stockBoxesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  stockBoxCard: { width: 310, padding: 16, borderRadius: 12, borderWidth: 1, gap: 8 },
  stockBoxPhoto: { width: 56, height: 56, borderRadius: 12, backgroundColor: '#111C2E' },
  repairImg: { width: '100%', height: 130, borderRadius: 12, marginTop: 4 },
  toggleRowBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
});