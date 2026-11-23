import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Receipt, Wrench, Package, BarChart3 } from 'lucide-react-native';
import { useTheme, OwnerTab } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export const OwnerDock: React.FC = () => {
  const { colors, ownerTab, setOwnerTab } = useTheme();
  const { t } = useLanguage();

  const tabs: {
    id: OwnerTab;
    en: string;
    hi: string;
    Icon: React.ComponentType<any>;
  }[] = [
    { id: 'requests', en: 'Billing', hi: 'बिलिंग', Icon: Receipt },
    { id: 'repairs', en: 'Repairs', hi: 'रिपेयर', Icon: Wrench },
    { id: 'store', en: 'Stock', hi: 'स्टॉक', Icon: Package },
    { id: 'finance', en: 'Reports', hi: 'रिपोर्ट', Icon: BarChart3 },
  ];

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View
        style={[
          styles.dock,
          { backgroundColor: colors.dockBg, borderColor: colors.glassBorder },
        ]}
      >
        {tabs.map(({ id, en, hi, Icon }) => {
          const active = ownerTab === id;
          return (
            <TouchableOpacity
              key={id}
              style={[styles.tabBtn, active && styles.activeBtn]}
              onPress={() => setOwnerTab(id)}
              activeOpacity={0.8}
            >
              <Icon size={18} color={active ? '#FFFFFF' : colors.text} />
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  { color: active ? '#FFFFFF' : colors.text },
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
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 22,
    alignItems: 'center',
    zIndex: 50,
  },
  dock: {
    width: 364,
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
      android: { elevation: 6 },
      default: { boxShadow: '0px 8px 22px rgba(9, 13, 22, 0.09)' },
    }),
  },
  tabBtn: {
    width: 86,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 12,
    borderRadius: 26,
  },
  activeBtn: { backgroundColor: '#2563EB' },
  tabLabel: { fontSize: 11.5, fontWeight: '700' },
});