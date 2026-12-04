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
import { glassShadowStyle, type MobileGlassTheme } from '../../theme/glassTheme';
import type { PrimaryMobileTab } from '../../navigation/mobileOwnerNavigation';

interface GlassDockProps {
  activeTab: PrimaryMobileTab;
  onSelectTab: (tab: PrimaryMobileTab) => void;
  glass: MobileGlassTheme;
}

export const GlassDock: React.FC<GlassDockProps> = ({
  activeTab,
  onSelectTab,
  glass,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const items: {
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

  const bottomOffset = Math.max(insets.bottom + 8, 18);

  const webWrapStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          position: 'fixed',
          left: 20,
          right: 20,
          bottom: bottomOffset,
          paddingBottom: 0,
          zIndex: 60,
        } as unknown as ViewStyle)
      : { paddingBottom: bottomOffset };

  const webBackdrop: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(165%)',
          WebkitBackdropFilter: 'blur(20px) saturate(165%)',
        } as ViewStyle)
      : {};

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, webWrapStyle]}
    >
      <View
        style={[
          styles.dock,
          glassShadowStyle,
          webBackdrop,
          {
            backgroundColor: glass.dockBg,
            borderColor: glass.dockBorder,
            borderWidth: glass.hairlineWidth,
          },
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView
            intensity={glass.blurIntensity}
            tint={glass.blurTint}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
        )}

        {items.map(({ key, en, hi, Icon }) => {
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
                  backgroundColor: glass.accent,
                },
              ]}
            >
              <Icon
                size={19}
                color={active ? '#FFFFFF' : glass.textSecondary}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: active ? '#FFFFFF' : glass.textSecondary,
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
    left: 20,
    right: 20,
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
    minHeight: 48,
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