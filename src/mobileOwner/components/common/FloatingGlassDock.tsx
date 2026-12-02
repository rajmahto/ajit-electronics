import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayoutDashboard, Menu, Package, ReceiptText } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { type MobileThemeTokens } from '../../theme/mobileTheme';

export type PrimaryMobileTab = 'dashboard' | 'billing' | 'stock' | 'more';

interface Props {
  activeTab: PrimaryMobileTab;
  onSelectTab: (tab: PrimaryMobileTab) => void;
  tokens: MobileThemeTokens;
}

export const FloatingGlassDock: React.FC<Props> = ({ activeTab, onSelectTab, tokens }) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const tabs: {
    key: PrimaryMobileTab;
    en: string;
    hi: string;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }[] = [
    { key: 'dashboard', en: 'Dashboard', hi: 'डैशबोर्ड', Icon: LayoutDashboard },
    { key: 'billing', en: 'Billing', hi: 'बिलिंग', Icon: ReceiptText },
    { key: 'stock', en: 'Stock', hi: 'स्टॉक', Icon: Package },
    { key: 'more', en: 'More', hi: 'और', Icon: Menu },
  ];

  const webBackdrop: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        } as ViewStyle)
      : {};

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          paddingBottom: Math.max(insets.bottom + 6, 16),
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          webBackdrop,
          {
            backgroundColor: tokens.dockBg,
            borderColor: tokens.dockBorder,
            borderWidth: tokens.hairlineWidth,
          },
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView intensity={28} tint="default" pointerEvents="none" style={StyleSheet.absoluteFill} />
        )}

        {tabs.map(({ key, en, hi, Icon }) => {
          const active = activeTab === key;
          return (
            <TouchableOpacity
              key={key}
              activeOpacity={0.82}
              onPress={() => onSelectTab(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.tabBtn,
                active && {
                  backgroundColor: tokens.accent,
                },
              ]}
            >
              <Icon size={19} color={active ? '#FFFFFF' : tokens.textSecondary} />
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: active ? '#FFFFFF' : tokens.textSecondary,
                    fontWeight: active ? '700' : '500',
                  },
                ]}
              >
                {t(en, hi)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 0,
    alignItems: 'center',
    zIndex: 50,
  },
  dock: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: 30,
    overflow: 'hidden',
  },
  tabBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 11,
  },
});