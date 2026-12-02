import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS_CONFIG } from '../config/business.config';
import { getMobileFirebaseApp } from './services/firebase/firebaseClient';
import { createMobileGlassTheme } from './theme/glassTheme';
import { GlassCard } from './components/glass/GlassCard';
import { GlassDock } from './components/glass/GlassDock';
import {
  BillingPlaceholderScreen,
  DashboardPlaceholderScreen,
  MorePlaceholderScreen,
  StockPlaceholderScreen,
} from './screens/PlaceholderScreens';
import type {
  MoreModuleKey,
  PrimaryMobileTab,
} from './navigation/mobileOwnerNavigation';

export const MobileOwnerApp: React.FC = () => {
  const { t } = useLanguage();
  const { theme, accentColor, isShopOpen, toggleShopOpen } = useTheme();

  const [activeTab, setActiveTab] = useState<PrimaryMobileTab>('dashboard');
  const [moreModule, setMoreModule] = useState<MoreModuleKey>('menu');

  const glass = useMemo(
    () => createMobileGlassTheme(theme, accentColor),
    [theme, accentColor]
  );

  const firebaseState = useMemo(() => getMobileFirebaseApp(), []);

  const handleSelectTab = (tab: PrimaryMobileTab) => {
    setActiveTab(tab);
    if (tab === 'more') {
      setMoreModule('menu');
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.root, { backgroundColor: glass.canvasBg }]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: glass.subtleSectionBg,
            borderBottomColor: glass.glassBorder,
            borderBottomWidth: glass.hairlineWidth,
          },
        ]}
      >
        <View style={styles.brandGroup}>
          <View style={[styles.logoMark, { backgroundColor: glass.accent }]}>
            <Text style={styles.logoText}>AE</Text>
          </View>
          <View>
            <Text
              numberOfLines={1}
              style={[styles.brandName, { color: glass.textPrimary }]}
            >
              {BUSINESS_CONFIG.name}
            </Text>
            <Text style={[styles.brandSub, { color: glass.textSecondary }]}>
              {t('Mobile Owner Desk', 'मोबाइल ओनर डेस्क')}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={toggleShopOpen}
          style={[
            styles.statusPill,
            {
              backgroundColor: isShopOpen
                ? 'rgba(5, 150, 105, 0.12)'
                : 'rgba(220, 38, 38, 0.12)',
              borderColor: isShopOpen ? '#059669' : '#DC2626',
              borderWidth: glass.hairlineWidth,
            },
          ]}
        >
          <View
            style={[
              styles.dot,
              { backgroundColor: isShopOpen ? '#059669' : '#DC2626' },
            ]}
          />
          <Text
            style={[
              styles.statusText,
              { color: isShopOpen ? '#059669' : '#DC2626' },
            ]}
          >
            {isShopOpen ? t('Shop Open', 'दुकान खुली') : t('Shop Closed', 'दुकान बंद')}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {firebaseState.error && (
          <GlassCard glass={glass} highlighted>
            <Text style={[styles.warnText, { color: '#DC2626' }]}>
              {firebaseState.error}
            </Text>
          </GlassCard>
        )}

        {!firebaseState.isConfigured && (
          <GlassCard glass={glass}>
            <Text style={[styles.infoText, { color: glass.textSecondary }]}>
              {t(
                'Firebase env variables not set yet (Phase 1 foundation active).',
                'Firebase env अभी सेट नहीं हैं (फेज 1 फाउंडेशन चालू है)।'
              )}
            </Text>
          </GlassCard>
        )}

        {activeTab === 'dashboard' && <DashboardPlaceholderScreen glass={glass} />}
        {activeTab === 'billing' && <BillingPlaceholderScreen glass={glass} />}
        {activeTab === 'stock' && <StockPlaceholderScreen glass={glass} />}
        {activeTab === 'more' && (
          <MorePlaceholderScreen
            glass={glass}
            activeModule={moreModule}
            onSelectModule={setMoreModule}
          />
        )}
      </ScrollView>

      <GlassDock
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        glass={glass}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    minHeight: 58,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  brandName: {
    fontSize: 15,
    fontWeight: '700',
  },
  brandSub: {
    fontSize: 11.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 116,
    gap: 14,
  },
  warnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  infoText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
});