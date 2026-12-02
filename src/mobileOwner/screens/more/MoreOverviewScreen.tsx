import React from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  BarChart3,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  Users,
  Wrench,
} from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '../../../context/ThemeContext';
import { BUSINESS_CONFIG } from '../../../config/business.config';
import { DashboardCard } from '../../components/common/DashboardCard';
import { softShadowPreset, type MobileThemeTokens } from '../../theme/mobileTheme';
import type { MoreSubScreen } from './types';

interface Props {
  tokens: MobileThemeTokens;
  pendingRepairsCount: number;
  activeWarrantiesCount: number;
  lowStockCount: number;
  supplierCount: number;
  onNavigateSub: (screen: MoreSubScreen) => void;
  onLockDesk: () => void;
}

export const MoreOverviewScreen: React.FC<Props> = ({
  tokens,
  pendingRepairsCount,
  activeWarrantiesCount,
  lowStockCount,
  supplierCount,
  onNavigateSub,
  onLockDesk,
}) => {
  const { t } = useLanguage();
  const { isShopOpen, toggleShopOpen } = useTheme();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: tokens.textPrimary }]}>
          {t('Business Management', 'व्यापार प्रबंधन')}
        </Text>
        <Text style={[styles.subTitle, { color: tokens.textMuted }]}>
          {BUSINESS_CONFIG?.name || 'AJIT ENTERPRISES'}
        </Text>
      </View>

      {/* Shop Profile & Status Card */}
      <DashboardCard tokens={tokens} style={styles.shopCard}>
        <View style={styles.shopTopRow}>
          <View style={[styles.iconWrap, { backgroundColor: tokens.subtleBg }]}>
            <Store size={20} color={tokens.accent} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.shopName, { color: tokens.textPrimary }]}>
              {BUSINESS_CONFIG?.name || 'AJIT ENTERPRISES'}
            </Text>
            <View style={styles.metaRow}>
              <MapPin size={12} color={tokens.textMuted} />
              <Text numberOfLines={1} style={[styles.metaText, { color: tokens.textMuted }]}>
                {BUSINESS_CONFIG?.location || 'Bokaro, Jharkhand'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={toggleShopOpen}
            style={[
              styles.statusToggle,
              {
                backgroundColor: isShopOpen ? 'rgba(5, 150, 105, 0.12)' : 'rgba(220, 38, 38, 0.12)',
                borderColor: isShopOpen ? '#059669' : '#DC2626',
                borderWidth: tokens.hairlineWidth,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isShopOpen ? '#059669' : '#DC2626' },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: isShopOpen ? '#059669' : '#DC2626' },
              ]}
            >
              {isShopOpen ? t('Open', 'खुली') : t('Closed', 'बंद')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

        <View style={styles.shopBottomRow}>
          <TouchableOpacity
            style={styles.infoTouch}
            onPress={() => {
              if (BUSINESS_CONFIG?.primaryPhone) {
                Linking.openURL(`tel:${BUSINESS_CONFIG.primaryPhone}`).catch(() => {});
              }
            }}
          >
            <Phone size={13} color={tokens.accent} />
            <Text style={[styles.infoTouchText, { color: tokens.textSecondary }]}>
              {BUSINESS_CONFIG?.primaryPhone || 'N/A'}
            </Text>
          </TouchableOpacity>

          <View style={styles.infoTouch}>
            <Clock size={13} color={tokens.textMuted} />
            <Text style={[styles.infoTouchText, { color: tokens.textMuted }]}>
              {BUSINESS_CONFIG?.workingHours || '9:00 AM - 9:00 PM'}
            </Text>
          </View>
        </View>
      </DashboardCard>

      {/* Live Operational Metric Chips */}
      <View style={styles.metricsGrid}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onNavigateSub('repairs')}
          style={[
            styles.metricChip,
            softShadowPreset,
            { backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder, borderWidth: tokens.hairlineWidth },
          ]}
        >
          <View style={[styles.miniIcon, { backgroundColor: 'rgba(217, 119, 6, 0.12)' }]}>
            <Wrench size={14} color="#D97706" />
          </View>
          <View>
            <Text style={[styles.metricVal, { color: tokens.textPrimary }]}>
              {pendingRepairsCount}
            </Text>
            <Text style={[styles.metricLab, { color: tokens.textMuted }]}>
              {t('Repairs', 'रिपेयर')}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onNavigateSub('warranty')}
          style={[
            styles.metricChip,
            softShadowPreset,
            { backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder, borderWidth: tokens.hairlineWidth },
          ]}
        >
          <View style={[styles.miniIcon, { backgroundColor: 'rgba(5, 150, 105, 0.12)' }]}>
            <ShieldCheck size={14} color="#059669" />
          </View>
          <View>
            <Text style={[styles.metricVal, { color: tokens.textPrimary }]}>
              {activeWarrantiesCount}
            </Text>
            <Text style={[styles.metricLab, { color: tokens.textMuted }]}>
              {t('Warranties', 'वारंटी')}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onNavigateSub('suppliers')}
          style={[
            styles.metricChip,
            softShadowPreset,
            { backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder, borderWidth: tokens.hairlineWidth },
          ]}
        >
          <View style={[styles.miniIcon, { backgroundColor: 'rgba(37, 99, 235, 0.12)' }]}>
            <Truck size={14} color={tokens.accent} />
          </View>
          <View>
            <Text style={[styles.metricVal, { color: tokens.textPrimary }]}>
              {supplierCount}
            </Text>
            <Text style={[styles.metricLab, { color: tokens.textMuted }]}>
              {t('Suppliers', 'सप्लायर')}
            </Text>
          </View>
        </TouchableOpacity>

        <View
          style={[
            styles.metricChip,
            softShadowPreset,
            { backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder, borderWidth: tokens.hairlineWidth },
          ]}
        >
          <View style={[styles.miniIcon, { backgroundColor: 'rgba(220, 38, 38, 0.12)' }]}>
            <AlertTriangle size={14} color="#DC2626" />
          </View>
          <View>
            <Text style={[styles.metricVal, { color: tokens.textPrimary }]}>
              {lowStockCount}
            </Text>
            <Text style={[styles.metricLab, { color: tokens.textMuted }]}>
              {t('Low Stock', 'कम स्टॉक')}
            </Text>
          </View>
        </View>
      </View>

      {/* Primary Section: Operations */}
      <View style={styles.sectionWrap}>
        <Text style={[styles.sectionHeading, { color: tokens.textPrimary }]}>
          {t('Operations & Finance', 'संचालन व वित्त')}
        </Text>

        <DashboardCard tokens={tokens} style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateSub('customers')}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(37, 99, 235, 0.1)' }]}>
              <Users size={17} color={tokens.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {t('Customer Directory', 'ग्राहक खाता व सूची')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Purchases, lifetime spend, call & WhatsApp', 'खरीद इतिहास, कुल खर्च, कॉल व चैट')}
              </Text>
            </View>
            <ChevronRight size={17} color={tokens.textMuted} />
          </TouchableOpacity>

          <View style={[styles.innerDivider, { backgroundColor: tokens.cardBorder }]} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateSub('purchases')}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(5, 150, 105, 0.1)' }]}>
              <ShoppingBag size={17} color="#059669" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {t('Purchases & Inward Stock', 'खरीद व आवक स्टॉक')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Record stock bills, suppliers & payments', 'स्टॉक खरीद बिल, सप्लायर व भुगतान')}
              </Text>
            </View>
            <ChevronRight size={17} color={tokens.textMuted} />
          </TouchableOpacity>

          <View style={[styles.innerDivider, { backgroundColor: tokens.cardBorder }]} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateSub('suppliers')}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]}>
              <Truck size={17} color="#6366F1" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {t('Supplier Ledgers', 'सप्लायर खाता')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Manage vendor balances & pay outs', 'सप्लायर बकाया राशि व भुगतान')}
              </Text>
            </View>
            <ChevronRight size={17} color={tokens.textMuted} />
          </TouchableOpacity>

          <View style={[styles.innerDivider, { backgroundColor: tokens.cardBorder }]} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateSub('analytics')}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(217, 119, 6, 0.1)' }]}>
              <BarChart3 size={17} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {t('Analytics & Reports', 'रिपोर्ट व विश्लेषण')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Sales trend, gross profit, UPI vs Cash', 'बिक्री रुझान, मुनाफा, UPI बनाम कैश')}
              </Text>
            </View>
            <ChevronRight size={17} color={tokens.textMuted} />
          </TouchableOpacity>
        </DashboardCard>
      </View>

      {/* Secondary Section: Service & Protection */}
      <View style={styles.sectionWrap}>
        <Text style={[styles.sectionHeading, { color: tokens.textPrimary }]}>
          {t('Customer Support & Care', 'ग्राहक सेवा व सुरक्षा')}
        </Text>

        <DashboardCard tokens={tokens} style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateSub('repairs')}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(234, 88, 12, 0.1)' }]}>
              <Wrench size={17} color="#EA580C" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {t('Repair Management', 'रिपेयर सर्विस')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Device intake, quotes, pickup & tracking', 'डिवाइस जमा, मरम्मत अनुमान व डिलीवरी')}
              </Text>
            </View>
            <ChevronRight size={17} color={tokens.textMuted} />
          </TouchableOpacity>

          <View style={[styles.innerDivider, { backgroundColor: tokens.cardBorder }]} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateSub('warranty')}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(5, 150, 105, 0.1)' }]}>
              <ShieldCheck size={17} color="#059669" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {t('Warranty Tracking', 'वारंटी प्रबंधन')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Active, expiring soon & claim validation', 'सक्रिय वारंटी, समाप्त होने वाली व बिल जांच')}
              </Text>
            </View>
            <ChevronRight size={17} color={tokens.textMuted} />
          </TouchableOpacity>
        </DashboardCard>
      </View>

      {/* Tertiary Section: System & Security */}
      <View style={styles.sectionWrap}>
        <Text style={[styles.sectionHeading, { color: tokens.textPrimary }]}>
          {t('System & Preferences', 'सिस्टम व सेटिंग्स')}
        </Text>

        <DashboardCard tokens={tokens} style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateSub('settings')}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: tokens.subtleBg }]}>
              <Settings size={17} color={tokens.textPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {t('Shop Settings', 'दुकान सेटिंग्स')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Theme, accents, GST rates, language & profile', 'थीम, रंग, GST दर, भाषा व प्रोफाइल')}
              </Text>
            </View>
            <ChevronRight size={17} color={tokens.textMuted} />
          </TouchableOpacity>

          <View style={[styles.innerDivider, { backgroundColor: tokens.cardBorder }]} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={onLockDesk}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(220, 38, 38, 0.1)' }]}>
              <Lock size={17} color="#DC2626" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: '#DC2626' }]}>
                {t('Lock Owner Desk', 'मालिक डेस्क लॉक करें')}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textMuted }]}>
                {t('Require passkey to access owner dashboard', 'मालिक पैनल सुरक्षित करने हेतु तुरंत लॉक करें')}
              </Text>
            </View>
            <ChevronRight size={17} color="#DC2626" />
          </TouchableOpacity>
        </DashboardCard>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 130, gap: 16 },
  header: { gap: 2, paddingTop: 4 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  subTitle: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  shopCard: { padding: 14, gap: 10 },
  shopTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  shopName: { fontSize: 15, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  metaText: { fontSize: 11.5, fontWeight: '500' },
  statusToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11.5, fontWeight: '700' },
  divider: { height: 1, marginVertical: 2 },
  shopBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoTouch: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoTouchText: { fontSize: 11.5, fontWeight: '600' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metricChip: { width: '48.4%', borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  metricVal: { fontSize: 16, fontWeight: '800' },
  metricLab: { fontSize: 11, fontWeight: '600' },
  sectionWrap: { gap: 8 },
  sectionHeading: { fontSize: 13.5, fontWeight: '800', letterSpacing: -0.2, marginLeft: 2 },
  menuGroup: { padding: 4 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 12 },
  rowIconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 11, marginTop: 1 },
  innerDivider: { height: 1, marginLeft: 56 },
});