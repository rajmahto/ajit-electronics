import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ClipboardCheck,
  Home,
  ShoppingBag,
  Store,
  Wrench,
} from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '../../../context/ThemeContext';
import type { CustomerTabKey } from '../types/customer.types';

interface Props {
  activeTab: CustomerTabKey;
  onSelectTab: (tab: CustomerTabKey) => void;
}

export const CustomerMobileDock: React.FC<Props> = ({
  activeTab,
  onSelectTab,
}) => {
  const { t } = useLanguage();
  const { theme, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  const bottomOffset = Math.max(insets.bottom, 10) + 4;

  const tabs: {
    key: CustomerTabKey;
    en: string;
    hi: string;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }[] = [
    { key: 'ad', en: 'Home', hi: 'होम', Icon: Home },
    { key: 'products', en: 'Products', hi: 'सामान', Icon: ShoppingBag },
    { key: 'request', en: 'Repair', hi: 'रिपेयर', Icon: Wrench },
    { key: 'status', en: 'Track', hi: 'ट्रैक', Icon: ClipboardCheck },
    { key: 'shop', en: 'Shop', hi: 'दुकान', Icon: Store },
  ];

  const webGlass: ViewStyle =
    Platform.OS === 'web'
      ? ({
          position: 'fixed',
          left: 14,
          right: 14,
          bottom: bottomOffset,
          zIndex: 60,
        } as unknown as ViewStyle)
      : { bottom: bottomOffset };

  const webPillGlass: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(165%)',
          WebkitBackdropFilter: 'blur(20px) saturate(165%)',
        } as unknown as ViewStyle)
      : {};

  return (
    <View pointerEvents="box-none" style={[styles.outer, webGlass]}>
      <View
        style={[
          styles.pill,
          webPillGlass,
          {
            backgroundColor: isDark
              ? 'rgba(17, 24, 39, 0.66)'
              : 'rgba(255, 255, 255, 0.72)',
            borderColor: colors.border,
          },
        ]}
      >
        {tabs.map(({ key, en, hi, Icon }) => {
          const active = activeTab === key;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => onSelectTab(key)}
              activeOpacity={0.82}
              style={[
                styles.item,
                active && { backgroundColor: '#2563EB' },
              ]}
            >
              <Icon
                size={17}
                color={active ? '#FFFFFF' : colors.textMuted}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  { color: active ? '#FFFFFF' : colors.textMuted },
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
  outer: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
    zIndex: 50,
  },
  pill: {
    width: '100%',
    maxWidth: 380,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 5,
    borderRadius: 999,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
      },
      android: { elevation: 6 },
      default: { boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.14)' },
    }),
  },
  item: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});