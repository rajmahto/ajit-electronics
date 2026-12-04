import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  type ViewStyle,
} from 'react-native';
import {
  Home,
  Wrench,
  Search,
  ShoppingBag,
  Layers,
} from 'lucide-react-native';
import {
  useTheme,
  RepairDockTab,
  StoreDockTab,
} from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export const CustomerDock: React.FC = () => {
  const {
    colors,
    theme,
    customerMode,
    repairTab,
    setRepairTab,
    storeTab,
    setStoreTab,
  } = useTheme() as any;
  const { t } = useLanguage();
  const isDark = theme === 'dark' || theme === 'black';

  const repairItems: {
    id: RepairDockTab;
    labelEn: string;
    labelHi: string;
    Icon: React.ComponentType<any>;
  }[] = [
    { id: 'home', labelEn: 'Home', labelHi: 'होम', Icon: Home },
    { id: 'request', labelEn: 'Request', labelHi: 'रिक्वेस्ट', Icon: Wrench },
    { id: 'status', labelEn: 'Status', labelHi: 'स्टेटस', Icon: Search },
    { id: 'info', labelEn: 'Store', labelHi: 'स्टोर', Icon: ShoppingBag },
  ];

  const storeItems: {
    id: StoreDockTab;
    labelEn: string;
    labelHi: string;
    Icon: React.ComponentType<any>;
  }[] = [
    { id: 'home', labelEn: 'Home', labelHi: 'होम', Icon: Home },
    { id: 'products', labelEn: 'Items', labelHi: 'सामान', Icon: ShoppingBag },
    { id: 'categories', labelEn: 'Types', labelHi: 'कैटेगरी', Icon: Layers },
    { id: 'info', labelEn: 'Store', labelHi: 'स्टोर', Icon: ShoppingBag },
  ];

  const activeItems = customerMode === 'repair' ? repairItems : storeItems;
  const activeKey = customerMode === 'repair' ? repairTab : storeTab;

  const handleSelect = (id: string) => {
    if (customerMode === 'repair') {
      setRepairTab(id as RepairDockTab);
    } else {
      setStoreTab(id as StoreDockTab);
    }
  };

  const webWrapperStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          position: 'fixed',
          left: 14,
          right: 14,
          bottom: 20,
          zIndex: 60,
        } as unknown as ViewStyle)
      : {};

  const webGlassDockStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(165%)',
          WebkitBackdropFilter: 'blur(20px) saturate(165%)',
        } as unknown as ViewStyle)
      : {};

  const glassBg = isDark
    ? 'rgba(17, 24, 39, 0.66)'
    : 'rgba(255, 255, 255, 0.72)';

  return (
    <View style={[styles.wrapper, webWrapperStyle]} pointerEvents="box-none">
      <View
        style={[
          styles.dock,
          webGlassDockStyle,
          {
            backgroundColor: colors?.dockBg || glassBg,
            borderColor: colors?.glassBorder || 'rgba(148, 163, 184, 0.28)',
          },
        ]}
      >
        {activeItems.map(({ id, labelEn, labelHi, Icon }) => {
          const isActive = activeKey === id;
          return (
            <TouchableOpacity
              key={id}
              style={[styles.tabBtn, isActive && styles.activeTab]}
              onPress={() => handleSelect(id)}
              activeOpacity={0.8}
            >
              <Icon size={19} color={isActive ? '#FFFFFF' : colors.text} />
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  { color: isActive ? '#FFFFFF' : colors.text },
                ]}
              >
                {t(labelEn, labelHi)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 22,
    alignItems: 'center',
    zIndex: 50,
  },
  dock: {
    width: '100%',
    maxWidth: 364,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: 32,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#090D16',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 20,
      },
      android: {
        elevation: 6,
      },
      default: {
        boxShadow: '0px 8px 24px rgba(9, 13, 22, 0.12)',
      },
    }),
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 26,
  },
  activeTab: {
    backgroundColor: '#2563EB',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
});