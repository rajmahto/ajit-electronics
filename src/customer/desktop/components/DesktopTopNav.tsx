import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { Lock } from 'lucide-react-native';
import { BUSINESS_CONFIG } from '../../../config/business.config';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '../../../context/ThemeContext';
import type { DesktopTabKey } from '../types/desktop.types';

interface Props {
  activeTab: DesktopTabKey;
  onSelectTab: (tab: DesktopTabKey) => void;
  onOpenOwner?: () => void;
}

export const DesktopTopNav: React.FC<Props> = ({
  activeTab,
  onSelectTab,
  onOpenOwner,
}) => {
  const { t } = useLanguage();
  const { colors, theme, isShopOpen } = useTheme() as any;
  const isDark = theme === 'dark';

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = String(
    cfg.name || cfg.tradeName || 'AJIT ENTERPRISES'
  ).toUpperCase();
  const openNow: boolean = typeof isShopOpen === 'boolean' ? isShopOpen : true;

  const navItems: { key: DesktopTabKey; en: string; hi: string }[] = [
    { key: 'home', en: 'Home', hi: 'होम' },
    { key: 'products', en: 'Products', hi: 'सामान' },
    { key: 'repair', en: 'Repair', hi: 'रिपेयर' },
    { key: 'track', en: 'Track', hi: 'ट्रैक' },
    { key: 'shop', en: 'Shop', hi: 'दुकान' },
  ];

  const headerGlass: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        } as unknown as ViewStyle)
      : {};

  return (
    <View
      style={[
        styles.header,
        headerGlass,
        {
          backgroundColor: isDark
            ? 'rgba(15, 23, 42, 0.88)'
            : 'rgba(255, 255, 255, 0.88)',
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.inner}>
        {/* Brand + Open Status */}
        <View style={styles.leftBrand}>
          <TouchableOpacity
            onPress={() => onSelectTab('home')}
            activeOpacity={0.8}
            style={styles.brandBtn}
          >
            <View style={styles.brandDot} />
            <Text style={[styles.brandName, { color: colors.text }]}>
              {shopName}
            </Text>
          </TouchableOpacity>

          <View
            style={[
              styles.openBadge,
              {
                backgroundColor: openNow ? '#DCFCE7' : '#FEF3C7',
              },
            ]}
          >
            <View
              style={[
                styles.openDot,
                { backgroundColor: openNow ? '#15803D' : '#B45309' },
              ]}
            />
            <Text
              style={[
                styles.openText,
                { color: openNow ? '#166534' : '#92400E' },
              ]}
            >
              {openNow ? t('Open', 'खुला है') : t('Closed', 'बंद है')}
            </Text>
          </View>
        </View>

        {/* Center Nav Pill */}
        <View
          style={[
            styles.navPillGroup,
            {
              backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
              borderColor: colors.border,
            },
          ]}
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => onSelectTab(item.key)}
                activeOpacity={0.82}
                style={[
                  styles.navItem,
                  isActive && { backgroundColor: '#2563EB' },
                ]}
              >
                <Text
                  style={[
                    styles.navText,
                    { color: isActive ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  {t(item.en, item.hi)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Right Owner Entry */}
        <TouchableOpacity
          onPress={onOpenOwner}
          activeOpacity={0.8}
          style={[
            styles.ownerBtn,
            { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
          ]}
        >
          <Lock size={14} color={colors.textMuted} />
          <Text style={[styles.ownerText, { color: colors.textMuted }]}>
            {t('Owner Entry', 'ओनर एंट्री')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 1,
    zIndex: 40,
  },
  inner: {
    maxWidth: 1280,
    width: '100%',
    alignSelf: 'center',
    height: 64,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
  },
  leftBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#2563EB',
  },
  brandName: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  openDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  openText: {
    fontSize: 11,
    fontWeight: '600',
  },
  navPillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 999,
    borderWidth: 1,
    gap: 4,
  },
  navItem: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
  },
  navText: {
    fontSize: 12,
    fontWeight: '600',
  },
  ownerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  ownerText: {
    fontSize: 12,
    fontWeight: '600',
  },
});