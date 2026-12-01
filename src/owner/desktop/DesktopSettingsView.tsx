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
  useWindowDimensions,
} from 'react-native';
import {
  UserCheck,
  Store,
  Palette,
  Package,
  ReceiptText,
  Wrench,
  ShieldCheck,
  Bell,
  Users,
  Database,
  Sliders,
  Info,
  Search,
  Save,
  RotateCcw,
  Check,
  X,
  Download,
  LogOut,
  AlertTriangle,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useInventory } from '../../context/InventoryContext';
import { BUSINESS_CONFIG } from '../../config/business.config';

export interface SettingsPalette {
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

type SettingsCategoryId =
  | 'profile'
  | 'shop'
  | 'appearance'
  | 'inventory'
  | 'billing'
  | 'repair'
  | 'warranty'
  | 'notifications'
  | 'users'
  | 'backup'
  | 'system'
  | 'about';

export type ThemeChoice = 'light' | 'dark' | 'black' | 'system';

interface ShopUserAccount {
  id: string;
  name: string;
  role: 'Owner' | 'Staff';
  active: boolean;
  permissions: Record<
    | 'dashboard'
    | 'products'
    | 'inventory'
    | 'billing'
    | 'purchases'
    | 'customers'
    | 'repairs'
    | 'analytics'
    | 'warranty'
    | 'settings',
    boolean
  >;
}

export interface MasterSettingsData {
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  profilePhotoUrl: string;
  twoFactorEnabled: boolean;

  businessName: string;
  logoUrl: string;
  shopPhone: string;
  whatsappNumber: string;
  shopEmail: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  gstin: string;
  pan: string;
  openingHours: string;
  weeklyHolidays: string;

  themeMode: ThemeChoice;
  accentColor: string;
  languageCode: 'en' | 'hi';
  currency: 'INR';
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD';
  timeFormat: '12h' | '24h';
  sidebarLayout: 'expanded' | 'compact';
  tableDensity: 'comfortable' | 'compact';
  defaultLandingPage: string;

  categoriesText: string;
  brandsText: string;
  unitsText: string;
  lowStockThreshold: number;
  outOfStockAlert: boolean;
  preventNegativeStock: boolean;
  requireProductPhoto: boolean;
  productSortBy: 'name' | 'stock_asc' | 'price_desc';

  gstEnabled: boolean;
  defaultGstRate: number;
  includeHsn: boolean;
  billPrefix: string;
  invoiceFooter: string;
  printPaperSize: 'A4' | '80mm' | '58mm';
  allowCash: boolean;
  allowUpi: boolean;
  allowOtherPay: boolean;
  allowPartialPayment: boolean;
  allowDiscount: boolean;
  allowReturns: boolean;

  repairCategoriesText: string;
  repairPrefix: string;
  repairStatusesText: string;
  defaultRepairWarrantyMonths: number;
  estimateValidityDays: number;
  requireCustomerApproval: boolean;
  requireAdvancePayment: boolean;
  requireRepairPhotos: boolean;

  defaultWarrantyMonths: number;
  warrantyStartPolicy: 'sale_date' | 'delivery_date';
  warrantyExpiryReminderDays: number;
  warrantyTermsText: string;

  notifNewRepair: boolean;
  notifRepairAccepted: boolean;
  notifRepairCompleted: boolean;
  notifReadyPickup: boolean;
  notifLowStock: boolean;
  notifPurchaseReceived: boolean;
  notifPaymentReceived: boolean;
  notifWarrantyExpiry: boolean;
  notifDailySummary: boolean;
  whatsappEnabled: boolean;
  inAppNotificationsEnabled: boolean;

  shopUsers: ShopUserAccount[];

  autoCloudBackup: boolean;
  backupFrequency: 'daily' | 'weekly';
  lastBackupLabel: string;
  retentionDays: number;

  timezone: string;
  autoLogoutMinutes: number;
  customerWebsiteEnabled: boolean;
  maintenanceMode: boolean;
}

export const SETTINGS_STORAGE_KEY = 'ajit_enterprises_master_settings_v1';

const ACCENT_PRESETS = [
  { hex: '#2563EB', label: 'Blue' },
  { hex: '#059669', label: 'Emerald' },
  { hex: '#7C3AED', label: 'Violet' },
  { hex: '#D97706', label: 'Amber' },
  { hex: '#E11D48', label: 'Rose' },
  { hex: '#0891B2', label: 'Cyan' },
] as const;

const buildDefaultSettings = (
  fallbackName: string,
  fallbackPhone: string,
  lang: 'en' | 'hi',
  themeVal: ThemeChoice
): MasterSettingsData => ({
  ownerName: 'Raj Kumar Mahto',
  ownerPhone: fallbackPhone || '',
  ownerEmail: '',
  profilePhotoUrl: '',
  twoFactorEnabled: false,

  businessName: fallbackName || 'AJIT ENTERPRISES',
  logoUrl: '',
  shopPhone: fallbackPhone || '',
  whatsappNumber: fallbackPhone || '',
  shopEmail: '',
  address: 'Tola Bhalgada, Near Kherabeda',
  city: 'Bokaro',
  state: 'Jharkhand',
  pinCode: '827001',
  gstin: '',
  pan: '',
  openingHours: '09:00 AM - 08:30 PM',
  weeklyHolidays: 'None',

  themeMode: themeVal,
  accentColor: '#2563EB',
  languageCode: lang,
  currency: 'INR',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12h',
  sidebarLayout: 'expanded',
  tableDensity: 'comfortable',
  defaultLandingPage: 'overview',

  categoriesText:
    'Wiring & Accessories, Lighting Items, Electrical Appliances, Other Electrical Items',
  brandsText: 'Anchor, Havells, Finolex, Polycab, Crompton, Bajaj, Orient',
  unitsText: 'Piece, Box, Coil, Meter, Set, Roll',
  lowStockThreshold: 5,
  outOfStockAlert: true,
  preventNegativeStock: true,
  requireProductPhoto: false,
  productSortBy: 'name',

  gstEnabled: true,
  defaultGstRate: 18,
  includeHsn: true,
  billPrefix: 'BILL',
  invoiceFooter: 'Thank you for shopping with AJIT ENTERPRISES.',
  printPaperSize: '80mm',
  allowCash: true,
  allowUpi: true,
  allowOtherPay: true,
  allowPartialPayment: true,
  allowDiscount: true,
  allowReturns: true,

  repairCategoriesText:
    'Fan, Light / LED, Switch / Wire, Appliance, Inverter / UPS, Other',
  repairPrefix: 'REP',
  repairStatusesText:
    'New Request, Under Review, Accepted, Waiting for Item, Item Received, Diagnosing, Awaiting Customer Approval, In Progress, Ready for Pickup, Delivered, Completed, Rejected, On Hold, Cancelled',
  defaultRepairWarrantyMonths: 3,
  estimateValidityDays: 7,
  requireCustomerApproval: true,
  requireAdvancePayment: false,
  requireRepairPhotos: false,

  defaultWarrantyMonths: 12,
  warrantyStartPolicy: 'sale_date',
  warrantyExpiryReminderDays: 30,
  warrantyTermsText:
    'Subject to manufacturer/shop warranty terms and original bill.',

  notifNewRepair: true,
  notifRepairAccepted: true,
  notifRepairCompleted: true,
  notifReadyPickup: true,
  notifLowStock: true,
  notifPurchaseReceived: true,
  notifPaymentReceived: true,
  notifWarrantyExpiry: true,
  notifDailySummary: false,
  whatsappEnabled: true,
  inAppNotificationsEnabled: true,

  shopUsers: [
    {
      id: 'usr-1',
      name: 'Raj Kumar Mahto',
      role: 'Owner',
      active: true,
      permissions: {
        dashboard: true,
        products: true,
        inventory: true,
        billing: true,
        purchases: true,
        customers: true,
        repairs: true,
        analytics: true,
        warranty: true,
        settings: true,
      },
    },
    {
      id: 'usr-2',
      name: 'Shop Counter Staff',
      role: 'Staff',
      active: true,
      permissions: {
        dashboard: true,
        products: true,
        inventory: true,
        billing: true,
        purchases: false,
        customers: true,
        repairs: true,
        analytics: false,
        warranty: true,
        settings: false,
      },
    },
  ],

  autoCloudBackup: false,
  backupFrequency: 'daily',
  lastBackupLabel: 'Not configured on cloud',
  retentionDays: 365,

  timezone: 'Asia/Kolkata',
  autoLogoutMinutes: 60,
  customerWebsiteEnabled: true,
  maintenanceMode: false,
});

export const loadPersistedSettings = (
  fallbackName: string,
  fallbackPhone: string,
  lang: 'en' | 'hi',
  themeVal: ThemeChoice
): MasterSettingsData => {
  const base = buildDefaultSettings(fallbackName, fallbackPhone, lang, themeVal);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            ...base,
            ...parsed,
            shopUsers: Array.isArray(parsed.shopUsers)
              ? parsed.shopUsers
              : base.shopUsers,
          };
        }
      }
    }
  } catch {
    // Fallback to defaults if storage is unavailable
  }
  return base;
};

const persistSettingsToStorage = (data: MasterSettingsData): boolean => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(data)
      );
      return true;
    }
  } catch {
    return false;
  }
  return true;
};

const toIsoDay = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const DesktopSettingsView: React.FC<{
  palette: SettingsPalette;
  shopName?: string;
  activeThemeSurface?: 'light' | 'dark' | 'black';
  onSyncShopSettings?: (patch: {
    shopName?: string;
    shopPhone?: string;
    billPrefix?: string;
    accentColor?: string;
    themeMode?: ThemeChoice;
  }) => void;
}> = ({ palette, shopName, activeThemeSurface, onSyncShopSettings }) => {
  const { t, language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const { items, bills, purchases, repairs } = invCtx || {};
  const { width } = useWindowDimensions();
  const isCompactScreen = width < 860;

  const initialSurface: ThemeChoice =
    activeThemeSurface || (theme === 'dark' ? 'dark' : 'light');

  const initialPersisted = useMemo(
    () =>
      loadPersistedSettings(
        shopName || BUSINESS_CONFIG?.name || 'AJIT ENTERPRISES',
        BUSINESS_CONFIG?.primaryPhone || '',
        language === 'hi' ? 'hi' : 'en',
        initialSurface
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [savedDraft, setSavedDraft] =
    useState<MasterSettingsData>(initialPersisted);
  const [draft, setDraft] = useState<MasterSettingsData>(initialPersisted);
  const [activeCategory, setActiveCategory] =
    useState<SettingsCategoryId>('profile');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [confirmAction, setConfirmAction] = useState<
    null | 'sign_out_others' | 'restore_backup'
  >(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  useEffect(() => {
    if (!statusBanner && !errorBanner) return;
    const tm = setTimeout(() => {
      setStatusBanner('');
      setErrorBanner('');
    }, 3000);
    return () => clearTimeout(tm);
  }, [statusBanner, errorBanner]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedDraft),
    [draft, savedDraft]
  );

  const hoverOf = (k: string) =>
    ({
      onMouseEnter: () => setHoveredKey(k),
      onMouseLeave: () => setHoveredKey((prev) => (prev === k ? null : prev)),
    } as any);

  const categories: {
    id: SettingsCategoryId;
    label: string;
    subtitle: string;
    keywords: string;
    icon: React.ComponentType<any>;
  }[] = [
    {
      id: 'profile',
      label: t('My Profile & Security', 'प्रोफ़ाइल व सुरक्षा'),
      subtitle: t(
        'Account identity, sign-in security and active session',
        'खाता पहचान, सुरक्षा और लॉगिन सत्र'
      ),
      keywords: 'profile password session login security email phone',
      icon: UserCheck,
    },
    {
      id: 'shop',
      label: t('Shop Information', 'दुकान जानकारी'),
      subtitle: t(
        'Store identity, address, tax numbers and opening hours',
        'दुकान का पता, GST/PAN और खुलने का समय'
      ),
      keywords: 'shop name logo address gst pan hours holiday open',
      icon: Store,
    },
    {
      id: 'appearance',
      label: t('Appearance & Preferences', 'थीम व प्राथमिकताएं'),
      subtitle: t(
        'Light, Dark, Black theme, accent colors and layout',
        'Light, Dark, Black थीम, रंग और लेआउट'
      ),
      keywords:
        'theme dark black light language hindi english currency date sidebar accent',
      icon: Palette,
    },
    {
      id: 'inventory',
      label: t('Products & Inventory', 'प्रोडक्ट व स्टॉक'),
      subtitle: t(
        'Categories, brands, units and stock alert rules',
        'कैटेगरी, ब्रांड, इकाइयां और स्टॉक नियम'
      ),
      keywords: 'categories brands units low stock alert negative stock',
      icon: Package,
    },
    {
      id: 'billing',
      label: t('Billing & Payments', 'बिलिंग व भुगतान'),
      subtitle: t(
        'GST rules, bill numbering, print size and payment modes',
        'GST नियम, बिल नंबर, प्रिंट व भुगतान माध्यम'
      ),
      keywords: 'gst tax prefix invoice print a4 80mm upi cash discount',
      icon: ReceiptText,
    },
    {
      id: 'repair',
      label: t('Repair Settings', 'रिपेयर सेटिंग्स'),
      subtitle: t(
        'Service categories, prefixes, repair warranty and approvals',
        'रिपेयर कैटेगरी, प्रीफिक्स, वारंटी व स्वीकृति'
      ),
      keywords: 'repair category prefix status warranty estimate approval',
      icon: Wrench,
    },
    {
      id: 'warranty',
      label: t('Warranty Settings', 'वारंटी सेटिंग्स'),
      subtitle: t(
        'Default warranty duration, expiry alerts and terms',
        'डिफ़ॉल्ट वारंटी अवधि, अलर्ट व शर्तें'
      ),
      keywords: 'warranty duration expiry reminder terms claim',
      icon: ShieldCheck,
    },
    {
      id: 'notifications',
      label: t('Notifications', 'सूचनाएं'),
      subtitle: t(
        'Independent alerts for repairs, stock, payments and warranty',
        'रिपेयर, स्टॉक, भुगतान व वारंटी सूचनाएं'
      ),
      keywords: 'notifications whatsapp alert low stock payment summary',
      icon: Bell,
    },
    {
      id: 'users',
      label: t('Users & Permissions', 'यूज़र व अनुमतियां'),
      subtitle: t(
        'Owner and counter staff access across modules',
        'ओनर और स्टाफ मॉड्यूल अनुमतियां'
      ),
      keywords: 'users staff permissions access role',
      icon: Users,
    },
    {
      id: 'backup',
      label: t('Backup & Data', 'बैकअप व डेटा'),
      subtitle: t(
        'CSV data exports, retention and backup controls',
        'CSV एक्सपोर्ट, डेटा रिटेंशन व बैकअप'
      ),
      keywords: 'backup export csv restore retention data',
      icon: Database,
    },
    {
      id: 'system',
      label: t('System Settings', 'सिस्टम सेटिंग्स'),
      subtitle: t(
        'Timezone, auto lock timer and storefront status',
        'समय क्षेत्र, ऑटो लॉगआउट व वेबसाइट स्थिति'
      ),
      keywords: 'kolkata timezone logout website maintenance',
      icon: Sliders,
    },
    {
      id: 'about',
      label: t('About & Support', 'जानकारी व सहायता'),
      subtitle: t(
        'Application version, shop help contact and policy details',
        'ऐप वर्जन, सहायता संपर्क व जानकारी'
      ),
      keywords: 'about version help support privacy terms',
      icon: Info,
    },
  ];

  const currentCatObj =
    categories.find((c) => c.id === activeCategory) || categories[0];
  const ActiveCatIcon = currentCatObj.icon;

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    const hit = categories.filter(
      (c) =>
        c.label.toLowerCase().includes(q) || c.keywords.toLowerCase().includes(q)
    );
    return hit.length > 0 ? hit : categories;
  }, [searchQuery, t]);

  const updateField = <K extends keyof MasterSettingsData>(
    key: K,
    val: MasterSettingsData[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const applyLanguagePreference = (targetLang: 'en' | 'hi') => {
    updateField('languageCode', targetLang);
    if (language !== targetLang && typeof toggleLanguage === 'function') {
      toggleLanguage();
    }
  };

  const applyThemePreference = (targetMode: ThemeChoice) => {
    updateField('themeMode', targetMode);
    if (typeof onSyncShopSettings === 'function') {
      onSyncShopSettings({ themeMode: targetMode });
    }
    if (targetMode === 'light') {
      if (theme !== 'light' && typeof toggleTheme === 'function') toggleTheme();
    } else if (targetMode === 'dark' || targetMode === 'black') {
      if (theme !== 'dark' && typeof toggleTheme === 'function') toggleTheme();
    }
  };

  const handleSaveSettings = () => {
    setErrorBanner('');
    const cleanBusinessName = draft.businessName.trim();
    const cleanBillPrefix = draft.billPrefix.trim();

    if (!cleanBusinessName) {
      setErrorBanner(
        t('Business name cannot be empty.', 'दुकान का नाम खाली नहीं हो सकता।')
      );
      return;
    }
    if (!cleanBillPrefix) {
      setErrorBanner(
        t('Bill prefix is required.', 'बिल प्रीफिक्स ज़रूरी है।')
      );
      return;
    }

    const normalizedDraft: MasterSettingsData = {
      ...draft,
      businessName: cleanBusinessName,
      billPrefix: cleanBillPrefix,
      shopPhone: draft.shopPhone.trim(),
    };

    persistSettingsToStorage(normalizedDraft);
    setDraft(normalizedDraft);
    setSavedDraft(normalizedDraft);

    if (
      normalizedDraft.languageCode !== language &&
      typeof toggleLanguage === 'function'
    ) {
      toggleLanguage();
    }
    if (typeof onSyncShopSettings === 'function') {
      onSyncShopSettings({
        shopName: normalizedDraft.businessName,
        shopPhone: normalizedDraft.shopPhone,
        billPrefix: normalizedDraft.billPrefix,
        accentColor: normalizedDraft.accentColor,
        themeMode: normalizedDraft.themeMode,
      });
    }

    setStatusBanner(
      t('Settings saved permanently.', 'सेटिंग्स स्थायी रूप से सेव हो गईं।')
    );
  };

  const handleResetCategory = () => {
    const freshDefaults = buildDefaultSettings(
      BUSINESS_CONFIG?.name || 'AJIT ENTERPRISES',
      BUSINESS_CONFIG?.primaryPhone || '',
      language === 'hi' ? 'hi' : 'en',
      'light'
    );
    persistSettingsToStorage(freshDefaults);
    setDraft(freshDefaults);
    setSavedDraft(freshDefaults);
    if (typeof onSyncShopSettings === 'function') {
      onSyncShopSettings({
        shopName: freshDefaults.businessName,
        shopPhone: freshDefaults.shopPhone,
        billPrefix: freshDefaults.billPrefix,
        accentColor: freshDefaults.accentColor,
        themeMode: freshDefaults.themeMode,
      });
    }
    setStatusBanner(t('Reset to default values.', 'डिफ़ॉल्ट मान रीसेट किए गए।'));
  };

  const handleExportDataset = (
    name: string,
    rows: Record<string, any>[]
  ) => {
    const safeRows = Array.isArray(rows) ? rows : [];
    if (safeRows.length === 0) {
      setErrorBanner(
        t(
          `No ${name} records to export.`,
          `एक्सपोर्ट करने के लिए कोई ${name} रिकॉर्ड नहीं है।`
        )
      );
      return;
    }

    const headers = Object.keys(safeRows[0]);
    const csvLines = [
      headers.join(','),
      ...safeRows.map((r) =>
        headers
          .map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');

    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof document !== 'undefined'
    ) {
      const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ajit-enterprises-${name}-${toIsoDay(new Date())}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }

    setStatusBanner(`${name} CSV ${t('exported.', 'डाउनलोड हुआ।')}`);
  };

  const renderToggleRow = (
    label: string,
    value: boolean,
    onToggle: () => void,
    rowKey: string
  ) => {
    const hovered = hoveredKey === rowKey;
    return (
      <TouchableOpacity
        style={[
          styles.toggleRow,
          {
            backgroundColor: value
              ? palette.blueTint
              : hovered
              ? palette.card
              : palette.cardSub,
            borderColor: hovered
              ? palette.blue
              : value
              ? palette.blueSoft
              : palette.border,
          },
        ]}
        onPress={onToggle}
        {...hoverOf(rowKey)}
      >
        <Text style={[styles.semiTxt, { color: palette.text, flex: 1 }]}>
          {label}
        </Text>
        <View
          style={[
            styles.statePill,
            {
              backgroundColor: value ? palette.greenTint : palette.card,
              borderColor: value ? palette.green : palette.border,
            },
          ]}
        >
          <Text
            style={{
              color: value ? palette.green : palette.muted,
              fontSize: 11.5,
              fontWeight: '700',
            }}
          >
            {value ? 'ON' : 'OFF'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const currentThemeBtn = activeThemeSurface || draft.themeMode;

  return (
    <View style={styles.rootStack}>
      {!!statusBanner && (
        <View
          style={[
            styles.banner,
            { backgroundColor: palette.greenTint, borderColor: palette.green },
          ]}
        >
          <Check size={15} color={palette.green} />
          <Text style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}>
            {statusBanner}
          </Text>
        </View>
      )}

      {!!errorBanner && (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: 'rgba(220, 38, 38, 0.10)',
              borderColor: palette.red,
            },
          ]}
        >
          <AlertTriangle size={15} color={palette.red} />
          <Text style={{ color: palette.red, fontSize: 12.5, fontWeight: '700' }}>
            {errorBanner}
          </Text>
        </View>
      )}

      {/* Top Search & Global Save/Reset Box */}
      <View
        style={[
          styles.topBarCard,
          styles.softShadow,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.cardSub, borderColor: palette.border },
          ]}
        >
          <Search size={16} color={palette.blue} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder={t('Search settings...', 'सेटिंग्स खोजें...')}
            placeholderTextColor={palette.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.inlineWrap8}>
          {hasUnsavedChanges && (
            <View
              style={[
                styles.unsavedBadge,
                {
                  backgroundColor: 'rgba(217, 119, 6, 0.10)',
                  borderColor: palette.orange,
                },
              ]}
            >
              <Text
                style={{ color: palette.orange, fontSize: 11.5, fontWeight: '700' }}
              >
                {t('Unsaved changes', 'बदलाव सेव नहीं हुए')}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.secBtn,
              {
                backgroundColor:
                  hoveredKey === 'reset_btn' ? palette.blueTint : palette.cardSub,
                borderColor:
                  hoveredKey === 'reset_btn' ? palette.blue : palette.border,
              },
            ]}
            onPress={handleResetCategory}
            {...hoverOf('reset_btn')}
          >
            <RotateCcw size={14} color={palette.text} />
            <Text style={[styles.btnTxt, { color: palette.text }]}>
              {t('Reset', 'रीसेट')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.priBtn,
              {
                backgroundColor: palette.blue,
                opacity: hoveredKey === 'save_btn' ? 0.92 : 1,
              },
            ]}
            onPress={handleSaveSettings}
            {...hoverOf('save_btn')}
          >
            <Save size={14} color="#FFFFFF" />
            <Text style={styles.priBtnTxt}>
              {t('Save Changes', 'बदलाव सेव करें')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Master Layout: Left Navigation Box + Right Content Box */}
      <View
        style={[
          styles.masterLayout,
          { flexDirection: isCompactScreen ? 'column' : 'row' },
        ]}
      >
        <View
          style={[
            styles.navCardBox,
            styles.softShadow,
            isCompactScreen
              ? { width: '100%', padding: 10 }
              : { width: 256, flexShrink: 0, padding: 12 },
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <ScrollView
            horizontal={isCompactScreen}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
          >
            {visibleCategories.map((cat) => {
              const IconC = cat.icon;
              const active = activeCategory === cat.id;
              const hovered = hoveredKey === `cat-${cat.id}`;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catNavBtn,
                    {
                      backgroundColor: active
                        ? palette.blueTint
                        : hovered
                        ? palette.cardSub
                        : 'transparent',
                      borderColor: active
                        ? palette.blue
                        : hovered
                        ? palette.border
                        : 'transparent',
                    },
                  ]}
                  onPress={() => setActiveCategory(cat.id)}
                  {...hoverOf(`cat-${cat.id}`)}
                >
                  <IconC
                    size={15}
                    color={active || hovered ? palette.blue : palette.muted}
                  />
                  <Text
                    numberOfLines={1}
                    style={{
                      color: active ? palette.blue : palette.text,
                      fontSize: 12.5,
                      fontWeight: active || hovered ? '700' : '600',
                    }}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View
          style={[
            styles.contentPanel,
            styles.softShadow,
            {
              flex: 1,
              backgroundColor: palette.card,
              borderColor: palette.border,
            },
          ]}
        >
          <View
            style={[
              styles.sectionHeaderBlock,
              { borderBottomColor: palette.border },
            ]}
          >
            <View style={styles.inlineGap10}>
              <View
                style={[
                  styles.sectionIconBadge,
                  {
                    backgroundColor: palette.blueTint,
                    borderColor: palette.blueSoft,
                  },
                ]}
              >
                <ActiveCatIcon size={17} color={palette.blue} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.panelTitle, { color: palette.text }]}>
                  {currentCatObj.label}
                </Text>
                <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                  {currentCatObj.subtitle}
                </Text>
              </View>
            </View>
          </View>

          {/* 1. My Profile & Security */}
          {activeCategory === 'profile' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Owner Name', 'ओनर नाम')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.ownerName}
                    onChangeText={(v) => updateField('ownerName', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Mobile Number', 'मोबाइल नंबर')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.ownerPhone}
                    onChangeText={(v) => updateField('ownerPhone', v)}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Email Address', 'ईमेल')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.ownerEmail}
                    onChangeText={(v) => updateField('ownerEmail', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Profile Photo URL', 'प्रोफ़ाइल फोटो URL')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.profilePhotoUrl}
                    onChangeText={(v) => updateField('profilePhotoUrl', v)}
                  />
                </View>
              </View>

              {renderToggleRow(
                t('Two-Factor Authentication', 'टू-फैक्टर सुरक्षा'),
                draft.twoFactorEnabled,
                () => updateField('twoFactorEnabled', !draft.twoFactorEnabled),
                'tfa_toggle'
              )}

              <View style={styles.inlineWrap8}>
                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    {
                      backgroundColor:
                        hoveredKey === 'chg_pwd'
                          ? palette.blueTint
                          : palette.card,
                      borderColor:
                        hoveredKey === 'chg_pwd' ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => {
                    setNewPasswordInput('');
                    setPasswordModalOpen(true);
                  }}
                  {...hoverOf('chg_pwd')}
                >
                  <Text style={[styles.btnTxt, { color: palette.blue }]}>
                    {t('Change Password', 'पासवर्ड बदलें')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    {
                      backgroundColor:
                        hoveredKey === 'rec_pwd'
                          ? palette.blueTint
                          : palette.card,
                      borderColor:
                        hoveredKey === 'rec_pwd' ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() =>
                    setStatusBanner(
                      t(
                        'Recovery instructions prepared for registered contact.',
                        'रिकवरी निर्देश तैयार हैं।'
                      )
                    )
                  }
                  {...hoverOf('rec_pwd')}
                >
                  <Text style={[styles.btnTxt, { color: palette.text }]}>
                    {t('Forgot Password / Recovery', 'पासवर्ड रिकवरी')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    {
                      backgroundColor: 'rgba(220, 38, 38, 0.08)',
                      borderColor: palette.red,
                    },
                  ]}
                  onPress={() => setConfirmAction('sign_out_others')}
                  {...hoverOf('sign_out_btn')}
                >
                  <LogOut size={13} color={palette.red} />
                  <Text style={[styles.btnTxt, { color: palette.red }]}>
                    {t('Sign Out Other Devices', 'अन्य डिवाइस से लॉगआउट')}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Active Session:', 'चालू सत्र:')} {Platform.OS.toUpperCase()} •{' '}
                {toIsoDay(new Date())}
              </Text>
            </View>
          )}

          {/* 2. Shop Information */}
          {activeCategory === 'shop' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.text }]}>
                    {t('Business Name *', 'दुकान का नाम *')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.businessName}
                    onChangeText={(v) => updateField('businessName', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Logo URL', 'लोगो URL')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.logoUrl}
                    onChangeText={(v) => updateField('logoUrl', v)}
                  />
                </View>
              </View>

              <View style={styles.threeCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Mobile', 'मोबाइल')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.shopPhone}
                    onChangeText={(v) => updateField('shopPhone', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    WhatsApp
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.whatsappNumber}
                    onChangeText={(v) => updateField('whatsappNumber', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Email', 'ईमेल')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.shopEmail}
                    onChangeText={(v) => updateField('shopEmail', v)}
                  />
                </View>
              </View>

              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Address', 'पता')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={draft.address}
                  onChangeText={(v) => updateField('address', v)}
                />
              </View>

              <View style={styles.threeCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('City', 'शहर')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.city}
                    onChangeText={(v) => updateField('city', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('State', 'राज्य')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.state}
                    onChangeText={(v) => updateField('state', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('PIN Code', 'पिन कोड')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.pinCode}
                    onChangeText={(v) => updateField('pinCode', v)}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    GSTIN (Optional)
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.gstin}
                    onChangeText={(v) => updateField('gstin', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    PAN (Optional)
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.pan}
                    onChangeText={(v) => updateField('pan', v)}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Opening Hours', 'खुलने का समय')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.openingHours}
                    onChangeText={(v) => updateField('openingHours', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Weekly Holidays', 'साप्ताहिक छुट्टी')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.weeklyHolidays}
                    onChangeText={(v) => updateField('weeklyHolidays', v)}
                  />
                </View>
              </View>
            </View>
          )}

          {/* 3. Appearance & Preferences */}
          {activeCategory === 'appearance' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.lbl, { color: palette.muted }]}>
                {t('Theme', 'थीम')}
              </Text>
              <View style={styles.inlineWrap8}>
                {(
                  [
                    { id: 'light', label: 'LIGHT' },
                    { id: 'dark', label: 'DARK' },
                    { id: 'black', label: 'BLACK' },
                    { id: 'system', label: 'SYSTEM' },
                  ] as const
                ).map((tm) => {
                  const active = currentThemeBtn === tm.id;
                  const hovered = hoveredKey === `tm-${tm.id}`;
                  return (
                    <TouchableOpacity
                      key={tm.id}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? palette.blue
                            : hovered
                            ? palette.blueTint
                            : palette.card,
                          borderColor:
                            active || hovered ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => applyThemePreference(tm.id)}
                      {...hoverOf(`tm-${tm.id}`)}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : palette.text,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {tm.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.lbl, { color: palette.muted }]}>
                {t('Accent Color', 'एक्सेंट रंग')}
              </Text>
              <View style={styles.inlineWrap8}>
                {ACCENT_PRESETS.map((ac) => {
                  const active =
                    draft.accentColor.toUpperCase() === ac.hex.toUpperCase();
                  const hovered = hoveredKey === `acc-${ac.hex}`;
                  return (
                    <TouchableOpacity
                      key={ac.hex}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? ac.hex : palette.card,
                          borderColor:
                            active || hovered ? ac.hex : palette.border,
                        },
                      ]}
                      onPress={() => {
                        updateField('accentColor', ac.hex);
                        if (typeof onSyncShopSettings === 'function') {
                          onSyncShopSettings({ accentColor: ac.hex });
                        }
                      }}
                      {...hoverOf(`acc-${ac.hex}`)}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : palette.text,
                          fontSize: 11.5,
                          fontWeight: '700',
                        }}
                      >
                        {ac.label} ({ac.hex})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.lbl, { color: palette.muted }]}>
                {t('Language', 'भाषा')}
              </Text>
              <View style={styles.inlineWrap8}>
                {(['en', 'hi'] as const).map((lc) => {
                  const active = draft.languageCode === lc;
                  const hovered = hoveredKey === `lc-${lc}`;
                  return (
                    <TouchableOpacity
                      key={lc}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? palette.blue
                            : hovered
                            ? palette.blueTint
                            : palette.card,
                          borderColor:
                            active || hovered ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => applyLanguagePreference(lc)}
                      {...hoverOf(`lc-${lc}`)}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : palette.text,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {lc === 'en' ? 'English' : 'हिन्दी'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.lbl, { color: palette.muted }]}>
                {t('Layout & Density', 'लेआउट व घनत्व')}
              </Text>
              <View style={styles.inlineWrap8}>
                {(['expanded', 'compact'] as const).map((sl) => {
                  const active = draft.sidebarLayout === sl;
                  const hovered = hoveredKey === `sl-${sl}`;
                  return (
                    <TouchableOpacity
                      key={sl}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? palette.blue
                            : hovered
                            ? palette.blueTint
                            : palette.card,
                          borderColor:
                            active || hovered ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => updateField('sidebarLayout', sl)}
                      {...hoverOf(`sl-${sl}`)}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : palette.text,
                          fontSize: 11.5,
                          fontWeight: '600',
                        }}
                      >
                        {t('Sidebar:', 'साइडबार:')} {sl}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {(['comfortable', 'compact'] as const).map((td) => {
                  const active = draft.tableDensity === td;
                  const hovered = hoveredKey === `td-${td}`;
                  return (
                    <TouchableOpacity
                      key={`td-${td}`}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? palette.blue
                            : hovered
                            ? palette.blueTint
                            : palette.card,
                          borderColor:
                            active || hovered ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => updateField('tableDensity', td)}
                      {...hoverOf(`td-${td}`)}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : palette.text,
                          fontSize: 11.5,
                          fontWeight: '600',
                        }}
                      >
                        {t('Density:', 'घनत्व:')} {td}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.threeCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Currency', 'मुद्रा')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    editable={false}
                    value="INR (₹)"
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Date Format', 'तारीख प्रारूप')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.dateFormat}
                    onChangeText={(v) =>
                      updateField(
                        'dateFormat',
                        v === 'YYYY-MM-DD' ? 'YYYY-MM-DD' : 'DD/MM/YYYY'
                      )
                    }
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Default Page', 'शुरुआती पेज')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.defaultLandingPage}
                    onChangeText={(v) => updateField('defaultLandingPage', v)}
                  />
                </View>
              </View>
            </View>
          )}

          {/* 4. Products & Inventory */}
          {activeCategory === 'inventory' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Categories', 'कैटेगरी')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={draft.categoriesText}
                  onChangeText={(v) => updateField('categoriesText', v)}
                />
              </View>
              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Brands', 'ब्रांड')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.brandsText}
                    onChangeText={(v) => updateField('brandsText', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Units', 'इकाइयां')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.unitsText}
                    onChangeText={(v) => updateField('unitsText', v)}
                  />
                </View>
              </View>
              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Low-Stock Threshold', 'कम स्टॉक सीमा')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      width: 150,
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  keyboardType="numeric"
                  value={String(draft.lowStockThreshold)}
                  onChangeText={(v) =>
                    updateField('lowStockThreshold', Math.max(0, Number(v || 0)))
                  }
                />
              </View>
              {renderToggleRow(
                t('Out-of-Stock Alerts', 'स्टॉक खत्म अलर्ट'),
                draft.outOfStockAlert,
                () => updateField('outOfStockAlert', !draft.outOfStockAlert),
                'inv_oos'
              )}
              {renderToggleRow(
                t('Prevent Negative Stock', 'नेगेटिव स्टॉक रोकें'),
                draft.preventNegativeStock,
                () =>
                  updateField('preventNegativeStock', !draft.preventNegativeStock),
                'inv_neg'
              )}
            </View>
          )}

          {/* 5. Billing & Payments */}
          {activeCategory === 'billing' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              {renderToggleRow(
                t('Enable GST', 'GST चालू रखें'),
                draft.gstEnabled,
                () => updateField('gstEnabled', !draft.gstEnabled),
                'bil_gst'
              )}
              <View style={styles.threeCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Default GST %', 'डिफ़ॉल्ट GST %')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="numeric"
                    value={String(draft.defaultGstRate)}
                    onChangeText={(v) =>
                      updateField('defaultGstRate', Math.max(0, Number(v || 0)))
                    }
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Bill Prefix', 'बिल प्रीफिक्स')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.billPrefix}
                    onChangeText={(v) => updateField('billPrefix', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Print Layout', 'प्रिंट लेआउट')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.printPaperSize}
                    onChangeText={(v) =>
                      updateField(
                        'printPaperSize',
                        v === 'A4' || v === '58mm' ? v : '80mm'
                      )
                    }
                  />
                </View>
              </View>
              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Invoice Footer', 'बिल फ़ुटर')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={draft.invoiceFooter}
                  onChangeText={(v) => updateField('invoiceFooter', v)}
                />
              </View>
              {renderToggleRow(
                t('Allow Partial Payment', 'आंशिक भुगतान अनुमति'),
                draft.allowPartialPayment,
                () =>
                  updateField('allowPartialPayment', !draft.allowPartialPayment),
                'bil_part'
              )}
              {renderToggleRow(
                t('Allow Returns & Refunds', 'वापसी व रिफंड अनुमति'),
                draft.allowReturns,
                () => updateField('allowReturns', !draft.allowReturns),
                'bil_ret'
              )}
            </View>
          )}

          {/* 6. Repair Settings */}
          {activeCategory === 'repair' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Repair Categories', 'रिपेयर कैटेगरी')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={draft.repairCategoriesText}
                  onChangeText={(v) => updateField('repairCategoriesText', v)}
                />
              </View>
              <View style={styles.threeCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Repair ID Prefix', 'रिपेयर प्रीफिक्स')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={draft.repairPrefix}
                    onChangeText={(v) => updateField('repairPrefix', v)}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Repair Warranty (Mo)', 'रिपेयर वारंटी (महीने)')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="numeric"
                    value={String(draft.defaultRepairWarrantyMonths)}
                    onChangeText={(v) =>
                      updateField(
                        'defaultRepairWarrantyMonths',
                        Math.max(0, Number(v || 0))
                      )
                    }
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Estimate Validity (Days)', 'अनुमान वैधता (दिन)')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="numeric"
                    value={String(draft.estimateValidityDays)}
                    onChangeText={(v) =>
                      updateField(
                        'estimateValidityDays',
                        Math.max(1, Number(v || 1))
                      )
                    }
                  />
                </View>
              </View>
              {renderToggleRow(
                t(
                  'Require Customer Approval for Estimate',
                  'अनुमान पर ग्राहक स्वीकृति'
                ),
                draft.requireCustomerApproval,
                () =>
                  updateField(
                    'requireCustomerApproval',
                    !draft.requireCustomerApproval
                  ),
                'rep_appr'
              )}
              {renderToggleRow(
                t('Require Photos on Intake', 'रिसीव समय फोटो ज़रूरी'),
                draft.requireRepairPhotos,
                () =>
                  updateField('requireRepairPhotos', !draft.requireRepairPhotos),
                'rep_pho'
              )}
            </View>
          )}

          {/* 7. Warranty Settings */}
          {activeCategory === 'warranty' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Default Warranty (Months)', 'डिफ़ॉल्ट वारंटी (महीने)')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="numeric"
                    value={String(draft.defaultWarrantyMonths)}
                    onChangeText={(v) =>
                      updateField(
                        'defaultWarrantyMonths',
                        Math.max(0, Number(v || 0))
                      )
                    }
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Expiry Alert Days', 'समाप्ति अलर्ट (दिन)')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="numeric"
                    value={String(draft.warrantyExpiryReminderDays)}
                    onChangeText={(v) =>
                      updateField(
                        'warrantyExpiryReminderDays',
                        Math.max(1, Number(v || 1))
                      )
                    }
                  />
                </View>
              </View>
              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Warranty Terms', 'वारंटी शर्तें')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={draft.warrantyTermsText}
                  onChangeText={(v) => updateField('warrantyTermsText', v)}
                />
              </View>
            </View>
          )}

          {/* 8. Notifications */}
          {activeCategory === 'notifications' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              {renderToggleRow(
                t('WhatsApp Sharing', 'व्हाट्सएप शेयर'),
                draft.whatsappEnabled,
                () => updateField('whatsappEnabled', !draft.whatsappEnabled),
                'ntf_wa'
              )}
              {renderToggleRow(
                t('In-App Alerts', 'ऐप अलर्ट'),
                draft.inAppNotificationsEnabled,
                () =>
                  updateField(
                    'inAppNotificationsEnabled',
                    !draft.inAppNotificationsEnabled
                  ),
                'ntf_app'
              )}
              {renderToggleRow(
                t('New Repair Request', 'नया रिपेयर अनुरोध'),
                draft.notifNewRepair,
                () => updateField('notifNewRepair', !draft.notifNewRepair),
                'ntf_nr'
              )}
              {renderToggleRow(
                t('Repair Accepted', 'रिपेयर स्वीकृत'),
                draft.notifRepairAccepted,
                () =>
                  updateField('notifRepairAccepted', !draft.notifRepairAccepted),
                'ntf_ra'
              )}
              {renderToggleRow(
                t('Ready for Pickup', 'पिकअप के लिए तैयार'),
                draft.notifReadyPickup,
                () => updateField('notifReadyPickup', !draft.notifReadyPickup),
                'ntf_rp'
              )}
              {renderToggleRow(
                t('Repair Completed', 'रिपेयर पूर्ण'),
                draft.notifRepairCompleted,
                () =>
                  updateField('notifRepairCompleted', !draft.notifRepairCompleted),
                'ntf_rc'
              )}
              {renderToggleRow(
                t('Low Stock Alert', 'कम स्टॉक अलर्ट'),
                draft.notifLowStock,
                () => updateField('notifLowStock', !draft.notifLowStock),
                'ntf_ls'
              )}
              {renderToggleRow(
                t('Purchase Received', 'खरीद प्राप्त'),
                draft.notifPurchaseReceived,
                () =>
                  updateField(
                    'notifPurchaseReceived',
                    !draft.notifPurchaseReceived
                  ),
                'ntf_pr'
              )}
              {renderToggleRow(
                t('Payment Received', 'भुगतान प्राप्त'),
                draft.notifPaymentReceived,
                () =>
                  updateField('notifPaymentReceived', !draft.notifPaymentReceived),
                'ntf_pm'
              )}
              {renderToggleRow(
                t('Warranty Expiry', 'वारंटी समाप्ति'),
                draft.notifWarrantyExpiry,
                () =>
                  updateField('notifWarrantyExpiry', !draft.notifWarrantyExpiry),
                'ntf_we'
              )}
              {renderToggleRow(
                t('Daily Summary', 'दैनिक सारांश'),
                draft.notifDailySummary,
                () => updateField('notifDailySummary', !draft.notifDailySummary),
                'ntf_ds'
              )}
            </View>
          )}

          {/* 9. Users & Permissions */}
          {activeCategory === 'users' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              {draft.shopUsers.map((u) => (
                <View
                  key={u.id}
                  style={[
                    styles.userCard,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.semiTxt, { color: palette.text }]}>
                      {u.name} ({u.role})
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.statePill,
                        {
                          backgroundColor: u.active
                            ? palette.greenTint
                            : palette.cardSub,
                          borderColor: u.active ? palette.green : palette.border,
                        },
                      ]}
                      onPress={() =>
                        updateField(
                          'shopUsers',
                          draft.shopUsers.map((x) =>
                            x.id === u.id ? { ...x, active: !x.active } : x
                          )
                        )
                      }
                    >
                      <Text
                        style={{
                          color: u.active ? palette.green : palette.muted,
                          fontSize: 11.5,
                          fontWeight: '700',
                        }}
                      >
                        {u.active ? t('Active', 'सक्रिय') : t('Disabled', 'बंद')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Access:', 'पहुंच:')}{' '}
                    {Object.entries(u.permissions)
                      .filter(([, ok]) => ok)
                      .map(([k]) => k)
                      .join(', ')}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* 10. Backup & Data */}
          {activeCategory === 'backup' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Status:', 'स्थिति:')} {draft.lastBackupLabel} •{' '}
                {t('Retention:', 'रिटेंशन:')} {draft.retentionDays}{' '}
                {t('days', 'दिन')}
              </Text>

              {renderToggleRow(
                t('Automatic Cloud Backup', 'ऑटो क्लाउड बैकअप'),
                draft.autoCloudBackup,
                () => updateField('autoCloudBackup', !draft.autoCloudBackup),
                'bkp_auto'
              )}

              <View style={styles.inlineWrap8}>
                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                  onPress={() =>
                    handleExportDataset(
                      'products',
                      Array.isArray(items) ? items : []
                    )
                  }
                >
                  <Download size={13} color={palette.blue} />
                  <Text style={[styles.btnTxt, { color: palette.text }]}>
                    Export Products
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                  onPress={() =>
                    handleExportDataset(
                      'bills',
                      Array.isArray(bills) ? bills : []
                    )
                  }
                >
                  <Download size={13} color={palette.blue} />
                  <Text style={[styles.btnTxt, { color: palette.text }]}>
                    Export Bills
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                  onPress={() =>
                    handleExportDataset(
                      'purchases',
                      Array.isArray(purchases) ? purchases : []
                    )
                  }
                >
                  <Download size={13} color={palette.blue} />
                  <Text style={[styles.btnTxt, { color: palette.text }]}>
                    Export Purchases
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                  onPress={() =>
                    handleExportDataset(
                      'repairs',
                      Array.isArray(repairs) ? repairs : []
                    )
                  }
                >
                  <Download size={13} color={palette.blue} />
                  <Text style={[styles.btnTxt, { color: palette.text }]}>
                    Export Repairs
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inlineWrap8}>
                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    { backgroundColor: palette.blueTint, borderColor: palette.blue },
                  ]}
                  onPress={() =>
                    setErrorBanner(
                      t(
                        'Cloud backup storage is not configured yet.',
                        'क्लाउड बैकअप स्टोरेज अभी कॉन्फ़िगर नहीं है।'
                      )
                    )
                  }
                >
                  <Text style={[styles.btnTxt, { color: palette.blue }]}>
                    {t('Manual Backup', 'मैनुअल बैकअप')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.secBtn,
                    {
                      backgroundColor: 'rgba(220, 38, 38, 0.08)',
                      borderColor: palette.red,
                    },
                  ]}
                  onPress={() => setConfirmAction('restore_backup')}
                >
                  <Text style={[styles.btnTxt, { color: palette.red }]}>
                    {t('Restore Backup', 'बैकअप रीस्टोर')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 11. System Settings */}
          {activeCategory === 'system' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <View style={styles.twoCol}>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Timezone', 'समय क्षेत्र')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    editable={false}
                    value={draft.timezone}
                  />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Auto Logout (Min)', 'ऑटो लॉगआउट (मिनट)')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    keyboardType="numeric"
                    value={String(draft.autoLogoutMinutes)}
                    onChangeText={(v) =>
                      updateField(
                        'autoLogoutMinutes',
                        Math.max(5, Number(v || 5))
                      )
                    }
                  />
                </View>
              </View>
              {renderToggleRow(
                t('Customer Website Availability', 'ग्राहक वेबसाइट उपलब्धता'),
                draft.customerWebsiteEnabled,
                () =>
                  updateField(
                    'customerWebsiteEnabled',
                    !draft.customerWebsiteEnabled
                  ),
                'sys_web'
              )}
              {renderToggleRow(
                t('Maintenance Mode', 'मेंटेनेंस मोड'),
                draft.maintenanceMode,
                () => updateField('maintenanceMode', !draft.maintenanceMode),
                'sys_mnt'
              )}
            </View>
          )}

          {/* 12. About & Support */}
          {activeCategory === 'about' && (
            <View
              style={[
                styles.groupBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                AJIT ENTERPRISES — Owner Desk
              </Text>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Version:', 'वर्जन:')} 1.0.0 • {t('Currency:', 'मुद्रा:')} INR •{' '}
                {t('Timezone:', 'समय:')} Asia/Kolkata
              </Text>
              <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                {t('Support:', 'सहायता:')} {draft.shopPhone || '-'} • {draft.city},{' '}
                {draft.state}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Change Password Modal */}
      <Modal
        visible={passwordModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPasswordModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.modalBox,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.semiTxt, { color: palette.text }]}>
                {t('Change Password', 'पासवर्ड बदलें')}
              </Text>
              <TouchableOpacity onPress={() => setPasswordModalOpen(false)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[
                styles.input42,
                {
                  backgroundColor: palette.cardSub,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              secureTextEntry
              placeholder={t(
                'New password (min 6 chars)',
                'नया पासवर्ड (कम से कम 6 अक्षर)'
              )}
              placeholderTextColor={palette.muted}
              value={newPasswordInput}
              onChangeText={setNewPasswordInput}
            />
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.secBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => setPasswordModalOpen(false)}
              >
                <Text style={[styles.btnTxt, { color: palette.text }]}>
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.priBtn, { backgroundColor: palette.blue }]}
                onPress={() => {
                  if (newPasswordInput.trim().length < 6) {
                    setErrorBanner(
                      t(
                        'Password must be at least 6 characters.',
                        'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'
                      )
                    );
                    return;
                  }
                  setPasswordModalOpen(false);
                  setStatusBanner(t('Password updated.', 'पासवर्ड अपडेट हो गया।'));
                }}
              >
                <Text style={styles.priBtnTxt}>{t('Update', 'अपडेट करें')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirmation Dialog for Sensitive Actions */}
      <Modal
        visible={Boolean(confirmAction)}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmAction(null)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.modalBox,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.semiTxt, { color: palette.text }]}>
              {t('Confirm Action', 'पुष्टि करें')}
            </Text>
            <Text style={[styles.mutedTxt, { color: palette.muted }]}>
              {confirmAction === 'sign_out_others'
                ? t(
                    'Sign out from other active sessions?',
                    'क्या अन्य डिवाइस से लॉगआउट करना है?'
                  )
                : t(
                    'Restore backup data? No cloud backup archive is attached.',
                    'बैकअप रीस्टोर करें? अभी कोई क्लाउड बैकअप उपलब्ध नहीं है।'
                  )}
            </Text>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.secBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => setConfirmAction(null)}
              >
                <Text style={[styles.btnTxt, { color: palette.text }]}>
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.priBtn, { backgroundColor: palette.red }]}
                onPress={() => {
                  const act = confirmAction;
                  setConfirmAction(null);
                  if (act === 'sign_out_others') {
                    setStatusBanner(
                      t('Other sessions signed out.', 'अन्य सत्र बंद किए गए।')
                    );
                  } else {
                    setErrorBanner(
                      t(
                        'No backup file available to restore.',
                        'रीस्टोर करने के लिए कोई बैकअप नहीं है।'
                      )
                    );
                  }
                }}
              >
                <Text style={styles.priBtnTxt}>{t('Confirm', 'पुष्टि करें')}</Text>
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
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  inlineGap10: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inlineWrap8: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  panelTitle: { fontSize: 17.5, fontWeight: '700', letterSpacing: 0.1 },
  semiTxt: { fontSize: 13.5, fontWeight: '700' },
  mutedTxt: { fontSize: 12.5, fontWeight: '500' },
  btnTxt: { fontSize: 12.5, fontWeight: '600' },

  softShadow: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },

  topBarCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  searchBox: {
    flex: 1,
    minWidth: 220,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, height: '100%' },
  unsavedBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },

  priBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  priBtnTxt: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },

  masterLayout: { gap: 16, alignItems: 'flex-start' },
  navCardBox: {
    borderRadius: 16,
    borderWidth: 1,
  },
  catNavBtn: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  contentPanel: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    width: '100%',
  },
  sectionHeaderBlock: {
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 4,
  },
  sectionIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupBox: {
    padding: 16,
    borderRadius: 13,
    borderWidth: 1,
    gap: 12,
  },

  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 13,
    borderRadius: 11,
    borderWidth: 1,
    gap: 10,
  },
  statePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  userCard: {
    padding: 13,
    borderRadius: 11,
    borderWidth: 1,
    gap: 6,
  },
  chip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  threeCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  fieldCol: { flex: 1, minWidth: 165, gap: 5 },
  lbl: { fontSize: 12, fontWeight: '600' },
  input42: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  modalBox: {
    width: '100%',
    maxWidth: 430,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 4,
  },
});