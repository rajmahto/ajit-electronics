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
import { withAlpha, type MobileThemeTokens } from '../../theme/mobileTheme';

export type PrimaryMobileTab = 'dashboard' | 'billing' | 'stock' | 'more';

interface Props {
  activeTab: PrimaryMobileTab;
  onSelectTab: (tab: PrimaryMobileTab) => void;
  tokens: MobileThemeTokens;
}

export const FloatingGlassDock: React.FC<Props> = ({
  activeTab,
  onSelectTab,
  tokens,
}) => {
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

  const isLightSurface = tokens.canvasBg.toUpperCase() === '#F8FAFC';
  const glassBg = isLightSurface
    ? 'rgba(255, 255, 255, 0.66)'
    : withAlpha(tokens.cardBg, 0.64);

  const bottomOffset = Math.max(insets.bottom, 10);

  const webWrapStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          position: 'fixed',
          left: 16,
          right: 16,
          bottom: bottomOffset,
          zIndex: 60,
        } as unknown as ViewStyle)
      : { bottom: bottomOffset };

  const webDockStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backgroundColor: glassBg,
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          boxShadow: '0 10px 28px -6px rgba(15, 23, 42, 0.14)',
        } as unknown as ViewStyle)
      : { backgroundColor: glassBg };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, webWrapStyle]}>
      <View
        style={[
          styles.dock,
          webDockStyle,
          {
            borderColor: tokens.dockBorder,
            borderWidth: tokens.hairlineWidth,
          },
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView
            intensity={32}
            tint={isLightSurface ? 'light' : 'dark'}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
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
              <Icon
                size={19}
                color={active ? '#FFFFFF' : tokens.textSecondary}
              />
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