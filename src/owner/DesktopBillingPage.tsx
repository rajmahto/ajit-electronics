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
import {
  LayoutDashboard,
  Receipt,
  Package,
  Wallet,
  ChartNoAxesCombined,
  Wrench,
  Settings,
  LogOut,
  Sun,
  Moon,
  Languages,
  Search,
  FileText,
  MessageCircle,
  Plus,
  Upload,
  Camera,
  Image as ImageIcon,
  Check,
  ShoppingCart,
  ShieldCheck,
  Calendar,
  User,
  MapPin,
  Phone,
  Users,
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
import { createSaasPalette, SaasPalette } from '../components/SaasPrimitives';
import { DesktopOverviewView, OverviewTabTarget } from './desktop/DesktopOverviewView';
import { DesktopBillingView } from './desktop/DesktopBillingView';
import { DesktopCustomersView } from './desktop/DesktopCustomersView';

type DesktopPageTab = OverviewTabTarget;

const getTodayDisplay = (): string =>
  new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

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

  const invCtx = useInventory() as any;
  const {
    items,
    bills,
    recordPurchase,
    recordExpense,
    addNewProduct,
    getSalesSummary,
    getProductSalesBreakdown,
    isWarrantyExpired,
  } = invCtx;

  const { pendingRequests, acceptedRequests, acceptRequest } = useRepair();

  const isDark = theme === 'dark';
  const isWebDesktop = Platform.OS === 'web';

  const palette = useMemo(() => {
    const primaryBlue = '#2563EB';
    if (!isDark) {
      return {
        isDark: false,
        sidebarBg: '#FFFFFF',
        sidebarBorder: '#E6EAF2',
        sidebarText: '#1E293B',
        sidebarMuted: '#64748B',
        bg: '#F5F7FB',
        card: '#FFFFFF',
        cardSub: '#F8FAFC',
        border: '#E6EAF2',
        text: colors.text || '#0F172A',
        muted: colors.textMuted || '#64748B',
        blue: primaryBlue,
        blueSoft: '#60A5FA',
        blueTint: '#EFF6FF',
        green: '#059669',
        greenTint: '#ECFDF5',
        purple: '#4F46E5',
        purpleTint: '#EEF2FF',
        orange: '#D97706',
        orangeTint: '#FFFBEB',
        red: '#DC2626',
        redTint: '#FEF2F2',
      };
    }

    return {
      isDark: true,
      sidebarBg: '#111827',
      sidebarBorder: '#243044',
      sidebarText: '#F8FAFC',
      sidebarMuted: '#94A3B8',
      bg: '#0B1220',
      card: '#111C2E',
      cardSub: '#172338',
      border: '#263449',
      text: colors.text || '#F8FAFC',
      muted: colors.textMuted || '#94A3B8',
      blue: '#3B82F6',
      blueSoft: '#93C5FD',
      blueTint: 'rgba(59, 130, 246, 0.16)',
      green: '#10B981',
      greenTint: 'rgba(16, 185, 129, 0.14)',
      purple: '#818CF8',
      purpleTint: 'rgba(129, 140, 248, 0.14)',
      orange: '#F59E0B',
      orangeTint: 'rgba(245, 158, 11, 0.14)',
      red: '#EF4444',
      redTint: 'rgba(239, 68, 68, 0.14)',
    };
  }, [isDark, colors.text, colors.textMuted]);

  const saasPalette: SaasPalette = useMemo(
    () => createSaasPalette(isDark, palette.blue, palette.text, palette.muted),
    [isDark, palette.blue, palette.text, palette.muted]
  );

  const [activeTab, setActiveTab] = useState<DesktopPageTab>('overview');
  const [globalSearch, setGlobalSearch] = useState<string>('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [activeTab, fadeAnim]);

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

  // Earnings period state
  const [earningPeriod, setEarningPeriod] = useState<SummaryPeriod>('today');

  // Settings states
  const [shopHeaderName, setShopHeaderName] = useState<string>(
    BUSINESS_CONFIG.name || 'Ajit Electronics'
  );
  const [shopPhone, setShopPhone] = useState<string>(BUSINESS_CONFIG.primaryPhone);
  const [shopAddress, setShopAddress] = useState<string>(BUSINESS_CONFIG.location);
  const [billPrefix, setBillPrefix] = useState<string>('BILL');
  const [defaultWarrantyMonths, setDefaultWarrantyMonths] = useState<string>('12');
  const [autoWhatsappPrompt, setAutoWhatsappPrompt] = useState<boolean>(true);

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const activeEarningSummary = getSalesSummary(earningPeriod);
  const productBreakdown = getProductSalesBreakdown(earningPeriod);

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
        t(
          'Enter product name, cost rate and selling rate.',
          'प्रोडक्ट का नाम, खरीद रेट और बिक्री रेट डालें।'
        )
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

  const navItems: {
    id: DesktopPageTab;
    en: string;
    hi: string;
    Icon: React.ComponentType<any>;
  }[] = [
    { id: 'overview', en: 'Dashboard', hi: 'डैशबोर्ड', Icon: LayoutDashboard },
    { id: 'billing', en: 'Billing & POS', hi: 'बिलिंग', Icon: Receipt },
    { id: 'inventory', en: 'Products', hi: 'सामान', Icon: Package },
    { id: 'customers', en: 'Customers', hi: 'ग्राहक', Icon: Users },
    { id: 'ledger', en: 'Purchases', hi: 'खरीद', Icon: ShoppingCart },
    { id: 'analysis', en: 'Analytics', hi: 'एनालिटिक्स', Icon: ChartNoAxesCombined },
    { id: 'records', en: 'Warranty', hi: 'वारंटी', Icon: ShieldCheck },
    { id: 'repairs', en: 'Repairs', hi: 'रिपेयर', Icon: Wrench },
    { id: 'settings', en: 'Settings', hi: 'सेटिंग्स', Icon: Settings },
  ];

  const visibleStockItems = (items || []).filter((it: any) => {
    const catOk = stockFilterCat === 'all' ? true : it.category === stockFilterCat;
    if (!catOk) return false;
    const q = globalSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      it.name.toLowerCase().includes(q) ||
      it.brand.toLowerCase().includes(q)
    );
  });

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <View style={styles.shell}>
        <View
          style={[
            styles.sidebar,
            { backgroundColor: palette.sidebarBg, borderColor: palette.sidebarBorder },
          ]}
        >
          <View style={styles.sideTop}>
            <View style={styles.brandRow}>
              <View style={[styles.brandBadge, { backgroundColor: palette.blue }]}>
                <Text style={styles.brandBadgeText}>AE</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[styles.brandTitle, { color: palette.text }]}>
                  {shopHeaderName}
                </Text>
                <Text style={[styles.brandSub, { color: palette.muted }]}>
                  {t('Retail Desk', 'रिटेल डेस्क')}
                </Text>
              </View>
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
                      active && {
                        backgroundColor: palette.blueTint,
                        borderColor: palette.blue,
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => setActiveTab(id)}
                  >
                    <Icon
                      size={18}
                      color={active ? palette.blue : palette.sidebarMuted}
                      strokeWidth={active ? 2.2 : 1.8}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.navLabel,
                        { color: active ? palette.blue : palette.sidebarText },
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
              <Text numberOfLines={1} style={[styles.addrText, { color: palette.sidebarMuted }]}>
                {shopAddress}
              </Text>
            </View>
            <View style={styles.addrRow}>
              <Phone size={13} color={palette.sidebarMuted} />
              <Text style={[styles.addrText, { color: palette.sidebarMuted }]}>
                {shopPhone}
              </Text>
            </View>

            <View style={styles.utilRow}>
              <TouchableOpacity
                style={[styles.utilBtn, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                onPress={handleToggleLanguage}
              >
                <Languages size={14} color={palette.text} />
                <Text style={[styles.utilBtnText, { color: palette.text }]}>
                  {lang === 'en' ? 'EN' : 'HI'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.utilBtn, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                onPress={toggleTheme}
              >
                {isDark ? (
                  <Sun size={14} color={palette.blue} />
                ) : (
                  <Moon size={14} color={palette.blue} />
                )}
                <Text style={[styles.utilBtnText, { color: palette.text }]}>
                  {isDark ? t('Light', 'लाइट') : t('Dark', 'डार्क')}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.lockBtn, { backgroundColor: palette.redTint, borderColor: palette.border }]}
              onPress={() => {
                setIsOwnerAuthenticated(false);
                setRoute('customer');
              }}
            >
              <LogOut size={14} color={palette.red} />
              <Text style={[styles.lockBtnText, { color: palette.red }]}>
                {t('Lock Desk', 'डेस्क लॉक करें')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={styles.mainContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topHeaderBar}>
            <View style={{ gap: 2 }}>
              <Text style={[styles.headerHeading, { color: palette.text }]}>
                {activeTab === 'overview'
                  ? 'Overview Analytics'
                  : t(
                      navItems.find((n) => n.id === activeTab)?.en || 'Desk',
                      navItems.find((n) => n.id === activeTab)?.hi || 'डेस्क'
                    )}
              </Text>
              <Text style={[styles.headerSubtext, { color: palette.muted }]}>
                {shopHeaderName} •{' '}
                {t(
                  'Realtime Retail Operations & Cashflow',
                  'रियलटाइम दुकान प्रबंधन व कैशफ़्लो'
                )}
              </Text>
            </View>

            <View style={styles.headerRightArea}>
              <View
                style={[
                  styles.searchPill,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <Search size={15} color={palette.muted} />
                <TextInput
                  style={[styles.searchPillInput, { color: palette.text }]}
                  placeholder={t('Search metrics, items...', 'सर्च करें...')}
                  placeholderTextColor={palette.muted}
                  value={globalSearch}
                  onChangeText={setGlobalSearch}
                />
              </View>

              <View
                style={[
                  styles.calendarPill,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <Calendar size={14} color={palette.blue} />
                <Text style={[styles.pillLabel, { color: palette.text }]}>
                  {getTodayDisplay()}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.statusPill,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
                onPress={toggleShopOpen}
              >
                <View
                  style={[
                    styles.statusDot,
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
                  {isShopOpen ? 'Shop Open' : 'Closed'}
                </Text>
              </TouchableOpacity>

              <View
                style={[
                  styles.userChip,
                  { backgroundColor: palette.blueTint, borderColor: palette.border },
                ]}
              >
                <User size={15} color={palette.blue} />
                <Text style={[styles.userChipText, { color: palette.blue }]}>
                  {t('Admin', 'एडमिन')}
                </Text>
              </View>
            </View>
          </View>

          <Animated.View style={{ opacity: fadeAnim, gap: 18 }}>
            {activeTab === 'overview' && (
              <DesktopOverviewView
                palette={palette}
                onNavigate={(nextTab) => setActiveTab(nextTab)}
              />
            )}

            {activeTab === 'billing' && (
              <DesktopBillingView
                palette={palette}
                shopName={shopHeaderName}
                shopPhone={shopPhone}
                billPrefix={billPrefix}
                autoWhatsappPrompt={autoWhatsappPrompt}
              />
            )}

            {activeTab === 'customers' && (
              <DesktopCustomersView palette={saasPalette} />
            )}

            {activeTab === 'inventory' && (
              <View style={{ gap: 18 }}>
                <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <View style={styles.inlineStatsRow}>
                    <Plus size={17} color={palette.blue} />
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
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
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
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
                    {visibleStockItems.map((it: any) => {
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
                          <View style={styles.inlineStatsRow}>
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

                          <View style={styles.cardHeaderFlex}>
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
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}

            {activeTab === 'ledger' && (
              <View style={styles.twoCol}>
                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <View style={styles.inlineStatsRow}>
                    <ShoppingCart size={17} color={palette.blue} />
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
                      {t('Purchase Stock', 'स्टॉक खरीदें')}
                    </Text>
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
                    {(items || []).slice(0, 12).map((it: any) => {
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
                  <View style={styles.inlineStatsRow}>
                    <Wallet size={17} color={palette.blue} />
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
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
                    style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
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
            )}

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
                    <Text style={[styles.metaSmall, { color: palette.muted }]}>Period Sales</Text>
                    <Text style={[styles.kpiVal, { color: palette.blue }]}>
                      {formatINR(activeEarningSummary.totalSalesPaise)}
                    </Text>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <Text style={[styles.metaSmall, { color: palette.muted }]}>Period Expenses</Text>
                    <Text style={[styles.kpiVal, { color: palette.orange }]}>
                      {formatINR(activeEarningSummary.totalExpensePaise)}
                    </Text>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
                    <Text style={[styles.metaSmall, { color: palette.muted }]}>Net Profit</Text>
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

                <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {t('Product Sales Breakdown', 'प्रोडक्ट बिक्री विवरण')}
                  </Text>
                  <View style={styles.stockBoxesWrap}>
                    {(productBreakdown || []).map((prod: any) => (
                      <View
                        key={prod.productId}
                        style={[styles.stockBoxCard, { backgroundColor: palette.cardSub, borderColor: palette.border }]}
                      >
                        <View style={styles.inlineStatsRow}>
                          <Image source={{ uri: prod.imageUri }} style={styles.stockBoxPhoto} resizeMode="cover" />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[styles.metaSmall, { color: palette.muted, fontWeight: '700' }]}>{prod.brand}</Text>
                            <Text numberOfLines={1} style={[styles.itemBold, { color: palette.text }]}>{prod.productName}</Text>
                            <Text style={[styles.metaSmall, { color: palette.muted }]}>
                              {t('Stock Left:', 'बचा स्टॉक:')} {prod.currentStock}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.cardHeaderFlex}>
                          <Text style={[styles.metaSmall, { color: palette.muted }]}>
                            {t('Sold:', 'बिका:')} {prod.soldQty}
                          </Text>
                          <Text style={{ color: palette.green, fontSize: 14, fontWeight: '800' }}>
                            {formatINR(prod.earnedPaise)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {activeTab === 'repairs' && (
              <View style={styles.twoCol}>
                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {t('Pending Requests', 'पेंडिंग रिक्वेस्ट')} ({pendingRequests.length})
                  </Text>
                  {pendingRequests.map((r: any) => (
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
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {t('Accepted Repairs', 'स्वीकृत रिपेयर')} ({acceptedRequests.length})
                  </Text>
                  {acceptedRequests.map((r: any) => (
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

            {activeTab === 'records' && (
              <View style={[styles.boxCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  {t('Bills & Warranty Records', 'बिल व वारंटी रिकॉर्ड')} ({(bills || []).length})
                </Text>
                {(bills || []).map((b: BillingRecord) => {
                  const hasW = b.warrantyMonths > 0;
                  const exp = isWarrantyExpired(b);
                  const wCol = exp ? palette.red : palette.green;
                  const wLabel = exp
                    ? t('Warranty Completed', 'वारंटी समाप्त')
                    : t('Warranty Active', 'वारंटी चालू');

                  return (
                    <View key={b.id} style={[styles.miniBill, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                      <View style={styles.cardHeaderFlex}>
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
                        {t('Date:', 'तारीख:')} {b.purchasedDateLabel}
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

            {activeTab === 'settings' && (
              <View style={styles.twoCol}>
                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {t('Receipt & Shop Details', 'रसीद व दुकान विवरण')}
                  </Text>
                  <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Shop Name', 'दुकान का नाम')}</Text>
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
                  <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Address', 'पता')}</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                    value={shopAddress}
                    onChangeText={setShopAddress}
                  />
                </View>

                <View style={[styles.colCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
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
                      <Text style={[styles.fieldLabel, { color: palette.muted }]}>{t('Default Warranty (Mo)', 'डिफ़ॉल्ट वारंटी')}</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: palette.cardSub, borderColor: palette.border, color: palette.text }]}
                        keyboardType="numeric"
                        value={defaultWarrantyMonths}
                        onChangeText={setDefaultWarrantyMonths}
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
  sidebar: { width: 224, borderRightWidth: 1, paddingVertical: 18, paddingHorizontal: 12, justifyContent: 'space-between', gap: 14 },
  sideTop: { paddingHorizontal: 4 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandBadge: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  brandBadgeText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  brandTitle: { fontSize: 13.5, fontWeight: '800' },
  brandSub: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  navScroll: { flex: 1 },
  navStack: { gap: 4 },
  navBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9.5, paddingHorizontal: 11, borderRadius: 12 },
  navLabel: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  sideBottom: { gap: 8, paddingTop: 10, borderTopWidth: 1 },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  addrText: { flex: 1, fontSize: 11, fontWeight: '500' },
  utilRow: { flexDirection: 'row', gap: 6 },
  utilBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  utilBtnText: { fontSize: 11.5, fontWeight: '700' },
  lockBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  lockBtnText: { fontSize: 11.5, fontWeight: '800' },
  mainScroll: { flex: 1 },
  mainContent: { padding: 24, paddingBottom: 40, gap: 18 },
  topHeaderBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  headerHeading: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  headerSubtext: { fontSize: 13, fontWeight: '500' },
  headerRightArea: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  searchPill: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, width: 210, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  searchPillInput: { flex: 1, fontSize: 13, fontWeight: '500', height: '100%' },
  calendarPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 38, borderRadius: 12, borderWidth: 1 },
  pillLabel: { fontSize: 12, fontWeight: '700' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 38, borderRadius: 12, borderWidth: 1 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  userChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 38, borderRadius: 12, borderWidth: 1 },
  userChipText: { fontSize: 12.5, fontWeight: '800' },
  boxCard: { padding: 20, borderRadius: 18, borderWidth: 1, gap: 14 },
  boxTopBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  inlineStatsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardHeaderFlex: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chipBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  pickerRow: { gap: 10, paddingVertical: 2 },
  itemBold: { fontSize: 14, fontWeight: '700' },
  metaSmall: { fontSize: 12, fontWeight: '500' },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' },
  colCard: { flex: 1, minWidth: 420, padding: 22, borderRadius: 18, borderWidth: 1, gap: 14 },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kpiBox: { flex: 1, minWidth: 210, padding: 16, borderRadius: 16, borderWidth: 1, gap: 4 },
  kpiVal: { fontSize: 22, fontWeight: '800' },
  fieldLabel: { fontSize: 12, fontWeight: '700' },
  input: { height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13, fontWeight: '600' },
  modeChip: { paddingHorizontal: 14, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { paddingVertical: 11, paddingHorizontal: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  smallPrimary: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  outlineAction: { flex: 1, minWidth: 120, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  waAction: { flex: 1.3, minWidth: 145, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  miniBill: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  uploadPreview: { width: 78, height: 78, borderRadius: 12, backgroundColor: '#F1F5F9' },
  stockBoxesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  stockBoxCard: { width: 310, padding: 16, borderRadius: 14, borderWidth: 1, gap: 8 },
  stockBoxPhoto: { width: 56, height: 56, borderRadius: 12, backgroundColor: '#F1F5F9' },
  repairImg: { width: '100%', height: 130, borderRadius: 12, marginTop: 4 },
  toggleRowBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1 },
});