import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MessageCircle, Search, Wrench } from 'lucide-react-native';
import { BUSINESS_CONFIG } from '../../config/business.config';
import { STORE_PRODUCTS } from '../../config/products.data';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  initialCategory?: string;
}

const CATEGORIES = [
  { id: 'all', labelEn: 'All Products', labelHi: 'सभी सामान' },
  { id: 'fan', labelEn: 'Fans', labelHi: 'पंखे' },
  { id: 'pump', labelEn: 'Pumps', labelHi: 'पंप' },
  { id: 'appliances', labelEn: 'Appliances', labelHi: 'उपकरण' },
  { id: 'others', labelEn: 'Others', labelHi: 'अन्य' },
];

export const ProductsPage: React.FC<Props> = ({
  selectedCategory,
  onSelectCategory,
  initialCategory = 'all',
}) => {
  const { t } = useLanguage();
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';

  const [localCategory, setLocalCategory] = useState(
    selectedCategory || initialCategory || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (selectedCategory) {
      setLocalCategory(selectedCategory);
    }
  }, [selectedCategory]);

  const activeCategory = String(selectedCategory ?? localCategory).toLowerCase();

  const handleCategoryChange = (catId: string) => {
    setLocalCategory(catId);
    if (onSelectCategory) {
      onSelectCategory(catId);
    }
  };

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = cfg.name || cfg.tradeName || 'AJIT ENTERPRISES';
  const waPhone: string = String(
    cfg.whatsappPhone || cfg.primaryPhone || ''
  ).replace(/\D/g, '');

  const handleEnquireWhatsApp = (productName: string, price: number) => {
    const ratePart = price > 0 ? ` (₹${price.toLocaleString('en-IN')})` : '';
    const msg = encodeURIComponent(
      `Hi ${shopName}, I want to enquire on WhatsApp about ${productName}${ratePart}`
    );
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    Linking.openURL(url).catch(() => {
      Alert.alert(t('Unable to open WhatsApp', 'WhatsApp नहीं खुल सका'));
    });
  };

  const filteredProducts = useMemo(() => {
    const list = Array.isArray(STORE_PRODUCTS) ? STORE_PRODUCTS : [];
    return list.filter((p: any) => {
      if (p?.publicVisibility === false) return false;
      const matchCat =
        !activeCategory ||
        activeCategory === 'all' ||
        (p?.category &&
          String(p.category).toLowerCase().includes(activeCategory));
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        String(p?.name || '').toLowerCase().includes(q) ||
        String(p?.brand || '').toLowerCase().includes(q) ||
        String(p?.description || '').toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [activeCategory, searchQuery]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Page Title & Search Bar */}
      <View style={styles.headerBlock}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('Products Catalog', 'प्रोडक्ट्स कैटलॉग')}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {t(
            "In-store electronics — enquire on WhatsApp for today's rate.",
            'स्टोर का सामान — आज के रेट के लिए WhatsApp पर पूछें।'
          )}
        </Text>

        <View
          style={[
            styles.searchPill,
            {
              backgroundColor: isDark ? colors.card : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <Search size={16} color={colors.textMuted} />
          <TextInput
            placeholder={t(
              'Search fans, pumps, appliances...',
              'पंखे, पंप या उपकरण खोजें...'
            )}
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>
      </View>

      {/* Horizontal Category Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id.toLowerCase();
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => handleCategoryChange(cat.id)}
              activeOpacity={0.8}
              style={[
                styles.catPill,
                {
                  backgroundColor: isSelected
                    ? '#2563EB'
                    : isDark
                    ? colors.card
                    : '#FFFFFF',
                  borderColor: isSelected ? '#2563EB' : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.catPillText,
                  { color: isSelected ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                {t(cat.labelEn, cat.labelHi)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Product Cards List */}
      <View style={styles.listSection}>
        {filteredProducts.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: isDark ? colors.card : '#FFFFFF',
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('No products found', 'कोई सामान नहीं मिला')}
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              {t(
                'Try another search or category.',
                'दूसरा शब्द या कैटेगरी चुनें।'
              )}
            </Text>
          </View>
        ) : (
          filteredProducts.map((prod: any) => {
            const price =
              typeof prod?.pricePaise === 'number'
                ? Math.round(prod.pricePaise / 100)
                : Number(prod?.priceRupees || prod?.price || 0);
            const img = prod?.imageUri || prod?.frontImageUri || '';
            const specLine =
              prod?.subtitle ||
              prod?.description ||
              [prod?.category, prod?.warranty].filter(Boolean).join(' · ') ||
              t('Available in store', 'स्टोर में उपलब्ध');

            return (
              <View
                key={String(prod?.id || prod?.name)}
                style={[
                  styles.productCard,
                  {
                    backgroundColor: isDark ? colors.card : '#FFFFFF',
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.cardTop}>
                  {Boolean(img) ? (
                    <Image
                      source={{ uri: img }}
                      style={styles.thumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.thumb,
                        styles.thumbFallback,
                        { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                      ]}
                    >
                      <Wrench size={24} color={colors.textMuted} />
                    </View>
                  )}

                  <View style={styles.cardContent}>
                    <View style={styles.metaTopRow}>
                      <Text
                        numberOfLines={1}
                        style={[styles.brandText, { color: colors.textMuted }]}
                      >
                        {prod?.brand || shopName}
                      </Text>
                      <Text style={styles.inStockText}>
                        {t('In Stock', 'उपलब्ध')}
                      </Text>
                    </View>

                    <Text
                      numberOfLines={2}
                      style={[styles.productTitle, { color: colors.text }]}
                    >
                      {prod?.name}
                    </Text>

                    <Text
                      numberOfLines={1}
                      style={[styles.productSpec, { color: colors.textMuted }]}
                    >
                      {specLine}
                    </Text>

                    <Text style={[styles.priceText, { color: colors.text }]}>
                      {price > 0
                        ? `₹${price.toLocaleString('en-IN')}`
                        : t('Rate on enquiry', 'रेट पूछें')}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => handleEnquireWhatsApp(String(prod?.name || ''), price)}
                  activeOpacity={0.82}
                  style={[
                    styles.waPillBtn,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <MessageCircle size={15} color="#15803D" />
                  <Text style={[styles.waPillText, { color: colors.text }]}>
                    {t('Enquire on WhatsApp', 'WhatsApp पर पूछें')}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 108,
    gap: 18,
  },
  headerBlock: {
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 30,
    letterSpacing: -0.25,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    gap: 10,
    marginTop: 2,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 12,
      },
      android: { elevation: 2 },
      default: { boxShadow: '0 2px 12px -4px rgba(15, 23, 42, 0.04)' },
    }),
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  catPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  catPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listSection: {
    gap: 14,
  },
  productCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 12,
      },
      android: { elevation: 2 },
      default: { boxShadow: '0 2px 16px -4px rgba(15, 23, 42, 0.04)' },
    }),
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  thumb: {
    width: 88,
    height: 88,
    borderRadius: 12,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
    gap: 3,
  },
  metaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
  },
  inStockText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
    color: '#15803D',
  },
  productTitle: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  productSpec: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  priceText: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 24,
    marginTop: 4,
  },
  waPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    gap: 8,
  },
  waPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySub: {
    fontSize: 13,
  },
});