import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  LayoutDashboard,
  ReceiptText,
  Package,
  Users,
  ShoppingCart,
  ChartNoAxesCombined,
  ShieldCheck,
  Wrench,
  Settings,
  Lock,
  Plus,
  PanelLeftClose,
} from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { BUSINESS_CONFIG } from '../config/business.config';
import { DesktopBillingView } from './desktop/DesktopBillingView';
import { DesktopOverviewView } from './desktop/DesktopOverviewView';
import { DesktopInventoryView } from './desktop/DesktopInventoryView';
import { DesktopCustomersView } from './desktop/DesktopCustomersView';
import { DesktopPurchasesView } from './desktop/DesktopPurchasesView';
import { DesktopAnalysisView } from './desktop/DesktopAnalysisView';
import { DesktopWarrantyView } from './desktop/DesktopWarrantyView';
import { DesktopRepairsView } from './desktop/DesktopRepairsView';
import {
  DesktopSettingsView,
  loadPersistedSettings,
  type ThemeChoice,
} from './desktop/DesktopSettingsView';

type DesktopSection =
  | 'overview'
  | 'billing'
  | 'products'
  | 'customers'
  | 'purchases'
  | 'analytics'
  | 'warranty'
  | 'repairs'
  | 'settings';

export type ThemeSurfaceMode = 'light' | 'dark' | 'black';

const BRAND_NAME = 'AJIT ENTERPRISES';

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) {
    return `rgba(37, 99, 235, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const mixHexWithDark = (hex: string, ratioToAccent: number): string => {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return '#1E3A8A';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '#1E3A8A';
  const mr = Math.round(r * ratioToAccent);
  const mg = Math.round(g * ratioToAccent);
  const mb = Math.round(b * ratioToAccent);
  return `rgb(${mr}, ${mg}, ${mb})`;
};

const mixHexWithLight = (hex: string, accentWeight: number): string => {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return '#DBEAFE';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '#DBEAFE';
  const lightWeight = 1 - accentWeight;
  const mr = Math.round(r * accentWeight + 255 * lightWeight);
  const mg = Math.round(g * accentWeight + 255 * lightWeight);
  const mb = Math.round(b * accentWeight + 255 * lightWeight);
  return `rgb(${mr}, ${mg}, ${mb})`;
};

const smoothTransition = (extra?: Record<string, any>) =>
  Platform.OS === 'web'
    ? ({
        transition:
          'width 220ms cubic-bezier(0.22, 1, 0.36, 1), padding 220ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease, border-color 180ms ease',
        ...extra,
      } as any)
    : extra || {};

export const DesktopBillingPage: React.FC = () => {
  const { t, language } = useLanguage();
  const {
    theme,
    setRoute,
    isShopOpen,
    toggleShopOpen,
  } = useTheme();
  const { lockOwnerSession } = useTheme() as any;

  const { width } = useWindowDimensions();

  const persistedInit = useMemo(
    () =>
      loadPersistedSettings(
        BUSINESS_CONFIG?.name || BRAND_NAME,
        BUSINESS_CONFIG?.primaryPhone || '',
        language === 'hi' ? 'hi' : 'en',
        theme === 'dark' ? 'dark' : 'light'
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [section, setSection] = useState<DesktopSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    persistedInit.sidebarLayout === 'compact'
  );
  const [hoveredNavId, setHoveredNavId] = useState<string | null>(null);
  const [accentColor, setAccentColor] = useState<string>(
    persistedInit.accentColor || '#2563EB'
  );
  const [themeSurface, setThemeSurface] = useState<ThemeSurfaceMode | null>(
    persistedInit.themeMode === 'light' ||
      persistedInit.themeMode === 'dark' ||
      persistedInit.themeMode === 'black'
      ? persistedInit.themeMode
      : null
  );
  const [globalSearch] = useState('');

  // Shop settings state
  const [shopNameInput, setShopNameInput] = useState(
    persistedInit.businessName || BUSINESS_CONFIG?.name || BRAND_NAME
  );
  const [shopPhoneInput, setShopPhoneInput] = useState(
    persistedInit.shopPhone ?? BUSINESS_CONFIG?.primaryPhone ?? ''
  );
  const [billPrefixInput, setBillPrefixInput] = useState(
    persistedInit.billPrefix || 'BILL'
  );
  const [autoWhatsappPrompt] = useState(false);

  const activeBrandLabel = shopNameInput.trim() || BRAND_NAME;
  const effectiveSurface: ThemeSurfaceMode =
    themeSurface ?? (theme === 'dark' ? 'dark' : 'light');
  const isDark = effectiveSurface === 'dark' || effectiveSurface === 'black';
  const isPitchBlack = effectiveSurface === 'black';

  const selectedAccent = accentColor || '#2563EB';

  const palette = useMemo(() => {
    const primary = selectedAccent;
    const sameSecondColor = selectedAccent;

    if (isPitchBlack) {
      return {
        bg: '#000000',
        card: '#0B0B0F',
        cardSub: '#14141A',
        border: '#262630',
        text: '#F8FAFC',
        muted: '#9CA3AF',
        blue: primary,
        blueTint: hexToRgba(primary, 0.24),
        blueSoft: hexToRgba(primary, 0.36),
        green: '#10B981',
        greenTint: 'rgba(16, 185, 129, 0.16)',
        orange: '#F59E0B',
        red: '#EF4444',
        purple: sameSecondColor,
      };
    }

    if (isDark) {
      return {
        bg: '#090D16',
        card: '#111827',
        cardSub: '#1A2234',
        border: '#263146',
        text: '#F8FAFC',
        muted: '#94A3B8',
        blue: primary,
        blueTint: hexToRgba(primary, 0.22),
        blueSoft: hexToRgba(primary, 0.32),
        green: '#059669',
        greenTint: 'rgba(5, 150, 105, 0.16)',
        orange: '#D97706',
        red: '#DC2626',
        purple: sameSecondColor,
      };
    }

    return {
      bg: '#F1F5F9',
      card: '#FFFFFF',
      cardSub: '#F8FAFC',
      border: '#E2E8F0',
      text: '#111827',
      muted: '#64748B',
      blue: primary,
      blueTint: hexToRgba(primary, 0.16),
      blueSoft: hexToRgba(primary, 0.26),
      green: '#059669',
      greenTint: 'rgba(5, 150, 105, 0.10)',
      orange: '#D97706',
      red: '#DC2626',
      purple: sameSecondColor,
    };
  }, [isDark, isPitchBlack, selectedAccent]);

  const sidebarInk = useMemo(() => {
    if (isDark) {
      return {
        title: '#F8FAFC',
        sub: '#CBD5E1',
        item: '#E2E8F0',
        icon: '#CBD5E1',
      };
    }
    return {
      title: '#0F172A',
      sub: '#334155',
      item: '#0F172A',
      icon: '#334155',
    };
  }, [isDark]);

  const solidDeepSidebarStyle = useMemo(() => {
    const deepBg = isPitchBlack
      ? mixHexWithDark(selectedAccent, 0.28)
      : isDark
      ? mixHexWithDark(selectedAccent, 0.34)
      : mixHexWithLight(selectedAccent, 0.20);

    return smoothTransition({
      backgroundColor: deepBg,
      borderColor: selectedAccent,
    });
  }, [isDark, isPitchBlack, selectedAccent]);

  const navItems: {
    id: DesktopSection;
    en: string;
    hi: string;
    icon: React.ComponentType<any>;
  }[] = [
    { id: 'overview', en: 'Dashboard', hi: 'डैशबोर्ड', icon: LayoutDashboard },
    { id: 'billing', en: 'Billing & POS', hi: 'बिलिंग व POS', icon: ReceiptText },
    { id: 'products', en: 'Products', hi: 'प्रोडक्ट्स', icon: Package },
    { id: 'customers', en: 'Customers', hi: 'ग्राहक', icon: Users },
    { id: 'purchases', en: 'Purchases', hi: 'खरीद', icon: ShoppingCart },
    { id: 'analytics', en: 'Analytics', hi: 'रिपोर्ट', icon: ChartNoAxesCombined },
    { id: 'warranty', en: 'Warranty', hi: 'वारंटी', icon: ShieldCheck },
    { id: 'repairs', en: 'Repairs', hi: 'रिपेयर', icon: Wrench },
    { id: 'settings', en: 'Settings', hi: 'सेटिंग्स', icon: Settings },
  ];

  const todayDisplay = new Date().toLocaleDateString(
    language === 'hi' ? 'hi-IN' : 'en-IN',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }
  );

  const isCompactSidebar = width < 1080;
  const expandedWidth = isCompactSidebar ? 220 : 250;

  const hoverProps = (id: string) =>
    ({
      onMouseEnter: () => setHoveredNavId(id),
      onMouseLeave: () =>
        setHoveredNavId((prev) => (prev === id ? null : prev)),
    } as any);

  return (
    <View style={[styles.shell, { backgroundColor: palette.bg }]}>
      {sidebarCollapsed ? (
        /* Collapsed: Curved Floating Solid Deep Dock in Middle of Left Side */
        <View style={styles.collapsedDockWrapper}>
          <View
            style={[
              styles.floatingCurvedDock,
              solidDeepSidebarStyle,
              { width: 62, padding: 8 },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.aeCircleBtn,
                smoothTransition({
                  backgroundColor: palette.blue,
                  borderColor:
                    hoveredNavId === 'ae_toggle' ? '#FFFFFF' : palette.blue,
                }),
              ]}
              onPress={() => setSidebarCollapsed(false)}
              accessibilityLabel={t('Expand sidebar', 'साइडबार खोलें')}
              {...hoverProps('ae_toggle')}
            >
              <Text style={styles.aeCircleText}>AE</Text>
            </TouchableOpacity>

            <View
              style={[
                styles.navDivider,
                { backgroundColor: hexToRgba(selectedAccent, 0.35) },
              ]}
            />

            <View style={{ gap: 5 }}>
              {navItems.map((nv) => {
                const IconComp = nv.icon;
                const active = section === nv.id;
                const isHovered = hoveredNavId === nv.id;
                const label = t(nv.en, nv.hi);

                return (
                  <TouchableOpacity
                    key={nv.id}
                    style={[
                      styles.dockIconBtn,
                      smoothTransition({
                        backgroundColor: active
                          ? palette.blue
                          : isHovered
                          ? palette.blueSoft
                          : 'transparent',
                        borderColor:
                          active || isHovered ? palette.blue : 'transparent',
                      }),
                    ]}
                    onPress={() => setSection(nv.id)}
                    accessibilityLabel={label}
                    {...hoverProps(nv.id)}
                  >
                    <IconComp
                      size={17}
                      color={
                        active
                          ? '#FFFFFF'
                          : isHovered
                          ? palette.blue
                          : sidebarInk.icon
                      }
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View
              style={[
                styles.navDivider,
                { backgroundColor: hexToRgba(selectedAccent, 0.35) },
              ]}
            />

            <TouchableOpacity
              style={[
                styles.dockLockIconBtn,
                smoothTransition({
                  backgroundColor:
                    hoveredNavId === 'lock_btn'
                      ? 'rgba(220, 38, 38, 0.22)'
                      : 'rgba(220, 38, 38, 0.10)',
                  borderColor:
                    hoveredNavId === 'lock_btn'
                      ? palette.red
                      : 'rgba(220, 38, 38, 0.35)',
                }),
              ]}
              onPress={() => {
                if (typeof lockOwnerSession === 'function') {
                  lockOwnerSession();
                }
                setRoute('customer');
              }}
              {...hoverProps('lock_btn')}
            >
              <Lock size={14} color={palette.red} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Expanded: Floating Curved Solid Deep Sidebar with Collapse Button */
        <View style={styles.expandedDockWrapper}>
          <View
            style={[
              styles.floatingExpandedDock,
              solidDeepSidebarStyle,
              {
                width: expandedWidth,
                padding: 14,
              },
            ]}
          >
            <View style={{ gap: 11 }}>
              <View style={styles.brandRow}>
                <View
                  style={[
                    styles.aeCircleBtn,
                    {
                      backgroundColor: palette.blue,
                      borderColor: palette.blue,
                    },
                  ]}
                >
                  <Text style={styles.aeCircleText}>AE</Text>
                </View>

                <View style={{ flex: 1, gap: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={[styles.sidebarBrandName, { color: sidebarInk.title }]}
                  >
                    {activeBrandLabel}
                  </Text>
                  <Text style={[styles.sidebarSubText, { color: sidebarInk.sub }]}>
                    {t('Owner Desk', 'ओनर डेस्क')}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.collapseBtn,
                    smoothTransition({
                      backgroundColor:
                        hoveredNavId === 'collapse_btn'
                          ? palette.blue
                          : palette.blueTint,
                      borderColor:
                        hoveredNavId === 'collapse_btn'
                          ? palette.blue
                          : hexToRgba(selectedAccent, 0.45),
                    }),
                  ]}
                  onPress={() => setSidebarCollapsed(true)}
                  accessibilityLabel={t('Collapse sidebar', 'साइडबार छोटा करें')}
                  {...hoverProps('collapse_btn')}
                >
                  <PanelLeftClose
                    size={16}
                    color={
                      hoveredNavId === 'collapse_btn'
                        ? '#FFFFFF'
                        : sidebarInk.title
                    }
                  />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.navDivider,
                  { backgroundColor: hexToRgba(selectedAccent, 0.35) },
                ]}
              />

              <View style={{ gap: 5 }}>
                {navItems.map((nv) => {
                  const IconComp = nv.icon;
                  const active = section === nv.id;
                  const isHovered = hoveredNavId === nv.id;
                  const label = t(nv.en, nv.hi);

                  return (
                    <TouchableOpacity
                      key={nv.id}
                      style={[
                        styles.navBtn,
                        smoothTransition({
                          backgroundColor: active
                            ? palette.blue
                            : isHovered
                            ? palette.blueSoft
                            : 'transparent',
                          borderColor:
                            active || isHovered ? palette.blue : 'transparent',
                        }),
                      ]}
                      onPress={() => setSection(nv.id)}
                      accessibilityLabel={label}
                      {...hoverProps(nv.id)}
                    >
                      <IconComp
                        size={17}
                        color={
                          active
                            ? '#FFFFFF'
                            : isHovered
                            ? palette.blue
                            : sidebarInk.icon
                        }
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.navBtnLabel,
                          {
                            color: active
                              ? '#FFFFFF'
                              : isHovered
                              ? palette.blue
                              : sidebarInk.item,
                            fontWeight: active || isHovered ? '700' : '600',
                          },
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.sidebarFooter,
                { borderTopColor: hexToRgba(selectedAccent, 0.30) },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.lockDeskPill,
                  smoothTransition({
                    backgroundColor:
                      hoveredNavId === 'lock_btn'
                        ? 'rgba(220, 38, 38, 0.18)'
                        : 'rgba(220, 38, 38, 0.08)',
                    borderColor:
                      hoveredNavId === 'lock_btn'
                        ? palette.red
                        : 'rgba(220, 38, 38, 0.30)',
                  }),
                ]}
                onPress={() => {
                  if (typeof lockOwnerSession === 'function') {
                    lockOwnerSession();
                  }
                  setRoute('customer');
                }}
                {...hoverProps('lock_btn')}
              >
                <Lock size={13} color={palette.red} />
                <Text
                  style={{
                    color: palette.red,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {t('Lock Desk', 'डेस्क लॉक करें')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Main Content Area */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBar}>
          <View style={{ gap: 2 }}>
            <Text style={[styles.pageHeading, { color: palette.text }]}>
              {t(
                navItems.find((n) => n.id === section)?.en || 'Dashboard',
                navItems.find((n) => n.id === section)?.hi || 'डैशबोर्ड'
              )}
            </Text>
            <Text style={[styles.headerSubText, { color: palette.muted }]}>
              {activeBrandLabel} • {t('Retail POS & Inventory', 'रिटेल POS व स्टॉक')}
            </Text>
          </View>

          <View style={styles.headerControls}>
            <View
              style={[
                styles.headerPill,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <Text style={{ color: palette.text, fontSize: 12, fontWeight: '600' }}>
                {todayDisplay}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.headerPill,
                {
                  backgroundColor: isShopOpen
                    ? palette.greenTint
                    : 'rgba(220, 38, 38, 0.10)',
                  borderColor: isShopOpen ? palette.green : palette.red,
                },
              ]}
              onPress={toggleShopOpen}
            >
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: isShopOpen ? palette.green : palette.red,
                }}
              />
              <Text
                style={{
                  color: isShopOpen ? palette.green : palette.red,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {isShopOpen ? t('Shop Open', 'दुकान खुली') : t('Shop Closed', 'दुकान बंद')}
              </Text>
            </TouchableOpacity>

            {section === 'products' && (
              <TouchableOpacity
                style={[styles.headerAddBtn, { backgroundColor: palette.blue }]}
                onPress={() => {
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('open-add-product-modal'));
                  }
                }}
              >
                <Plus size={15} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' }}>
                  {t('Add Product', 'सामान जोड़ें')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {section === 'overview' && (
          <DesktopOverviewView
            palette={palette}
            onNavigate={(tab) => {
              if (tab === 'overview') setSection('overview');
              else if (tab === 'billing') setSection('billing');
              else if (tab === 'inventory') setSection('products');
              else if (tab === 'customers') setSection('customers');
              else if (tab === 'records') setSection('purchases');
              else if (tab === 'analysis') setSection('analytics');
              else if (tab === 'repairs') setSection('repairs');
            }}
          />
        )}

        {section === 'billing' && (
          <DesktopBillingView
            palette={palette}
            shopName={activeBrandLabel}
            shopPhone={shopPhoneInput}
            billPrefix={billPrefixInput}
            autoWhatsappPrompt={autoWhatsappPrompt}
          />
        )}

        {section === 'products' && (
          <DesktopInventoryView
            palette={palette}
            globalSearch={globalSearch}
          />
        )}

        {section === 'customers' && (
          <DesktopCustomersView
            palette={palette}
          />
        )}

        {section === 'purchases' && (
          <DesktopPurchasesView
            palette={palette}
          />
        )}

        {section === 'analytics' && (
          <DesktopAnalysisView
            palette={palette}
            shopName={activeBrandLabel}
          />
        )}

        {section === 'warranty' && (
          <DesktopWarrantyView
            palette={palette}
          />
        )}

        {section === 'repairs' && (
          <DesktopRepairsView
            palette={palette}
            shopName={activeBrandLabel}
          />
        )}

        {section === 'settings' && (
          <DesktopSettingsView
            palette={palette}
            shopName={activeBrandLabel}
            activeThemeSurface={effectiveSurface}
            onSyncShopSettings={(patch: {
              shopName?: string;
              shopPhone?: string;
              billPrefix?: string;
              accentColor?: string;
              themeMode?: ThemeChoice;
            }) => {
              if (patch.shopName) setShopNameInput(patch.shopName);
              if (patch.shopPhone !== undefined) setShopPhoneInput(patch.shopPhone);
              if (patch.billPrefix) setBillPrefixInput(patch.billPrefix);
              if (patch.accentColor) setAccentColor(patch.accentColor);
              if (
                patch.themeMode === 'light' ||
                patch.themeMode === 'dark' ||
                patch.themeMode === 'black'
              ) {
                setThemeSurface(patch.themeMode);
              } else if (patch.themeMode === 'system') {
                setThemeSurface(null);
              }
            }}
          />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: 'row',
    alignSelf: 'stretch',
  },
  expandedDockWrapper: {
    alignSelf: 'stretch',
    paddingTop: 14,
    paddingBottom: 14,
    paddingLeft: 14,
    paddingRight: 4,
  },
  floatingExpandedDock: {
    flex: 1,
    borderRadius: 26,
    borderWidth: 1,
    justifyContent: 'space-between',
    gap: 12,
  },
  collapsedDockWrapper: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 4,
  },
  floatingCurvedDock: {
    borderRadius: 28,
    borderWidth: 1,
    gap: 8,
    alignItems: 'center',
  },
  aeCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aeCircleText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  collapseBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockIconBtn: {
    width: 40,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockLockIconBtn: {
    width: 38,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  sidebarBrandName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  sidebarSubText: {
    fontSize: 11,
    fontWeight: '600',
  },
  navDivider: {
    height: 1,
    width: '100%',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9.5,
    borderRadius: 13,
    borderWidth: 1,
  },
  navBtnLabel: {
    fontSize: 13.5,
    flex: 1,
  },
  sidebarFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  lockDeskPill: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  mainScrollContent: {
    padding: 20,
    gap: 14,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  pageHeading: {
    fontSize: 26,
    fontWeight: '700',
  },
  headerSubText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  headerControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  headerPill: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  headerAddBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});