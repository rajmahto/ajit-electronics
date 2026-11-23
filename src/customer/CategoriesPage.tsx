import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Layers, ArrowRight } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { STORE_CATEGORIES } from '../config/products.data';

export const CategoriesPage: React.FC = () => {
  const { t } = useLanguage();
  const { colors, setStoreTab } = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topHeader}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('Categories', 'कैटेगरी')}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {t('Browse inventory by category', 'सामान को कैटेगरी के अनुसार देखें')}
        </Text>
      </View>

      <View style={styles.stack}>
        {STORE_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[
              styles.catCard,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
            onPress={() => setStoreTab('products')}
            activeOpacity={0.8}
          >
            <View style={styles.iconBox}>
              <Layers size={22} color="#2563EB" />
            </View>

            <View style={styles.infoBlock}>
              <Text style={[styles.catName, { color: colors.text }]}>
                {t(cat.nameEn, cat.nameHi)}
              </Text>
              <Text style={[styles.countText, { color: colors.textMuted }]}>
                {cat.itemCount} {t('Items available', 'सामान उपलब्ध')}
              </Text>
            </View>

            <ArrowRight size={18} color="#2563EB" />
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: { shadowColor: '#090D16', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.05, shadowRadius: 14 },
  android: { elevation: 2 },
  default: { boxShadow: '0px 6px 16px rgba(9, 13, 22, 0.05)' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 115,
    gap: 16,
  },
  topHeader: { gap: 4 },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 12.5, lineHeight: 18 },
  stack: { gap: 14 },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    gap: 14,
    ...cardShadow,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBlock: { flex: 1, gap: 2 },
  catName: { fontSize: 15.5, fontWeight: '700' },
  countText: { fontSize: 12, fontWeight: '500' },
});