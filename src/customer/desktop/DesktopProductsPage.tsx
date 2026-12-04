import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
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
import { useInventory } from '../../context/InventoryContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  initialCategory?: string;
}

const CATEGORIES = [
  { id: 'all', labelEn: 'All Products', labelHi: 'सभी सामान' },
  { id: 'fan', labelEn: 'Fan', labelHi: 'पंखा' },
  { id: 'pump', labelEn: 'Pump', labelHi: 'पंप' },
  { id: 'appliances', labelEn: 'Appliances', labelHi: 'उपकरण' },
  { id: 'others', labelEn: 'Others', labelHi: 'अन्य' },
];

export const DesktopProductsPage: React.FC<Props> = ({
  initialCategory = 'all',
}) => {
  const { t } = useLanguage();
  const { colors, theme } = useTheme();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const isDark = theme === 'dark';

  const [category, setCategory] = useState(initialCategory || 'all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = cfg.name || cfg.tradeName || 'AJIT ENTERPRISES';
  const waPhone: string = String(
    cfg.whatsappPhone || cfg.primaryPhone || ''
  ).replace(/\D/g, '');

  const handleEnquire = (name: string, price: number) => {
    const rateTxt = price > 0 ? ` (₹${price.toLocaleString('en-IN')})` : '';
    const msg = encodeURIComponent(
      `Hi ${shopName}, I want to enquire on WhatsApp about ${name}${rateTxt}`
    );
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    Linking.openURL(url).catch(() => {
      Alert.alert(t('Unable to open WhatsApp', 'WhatsApp नहीं खुल सका'));
    });
  };

  const products = useMemo(() => {
    const list =
      Array.isArray(invCtx?.items) && invCtx.items.length > 0
        ? invCtx.items
        : Array.isArray(STORE_PRODUCTS)
        ? STORE_PRODUCTS
        : [];
    const activeCat = String(category || 'all').toLowerCase();
    const q = query.trim().toLowerCase();

    return list.filter((p: any) => {
      if (p?.publicVisibility === false) return false;
      const catBlob = `${p?.category || ''} ${p?.customCategory || ''} ${p?.name || ''}`.toLowerCase();
      const catOk =
        activeCat === 'all' ||
        (activeCat === 'others' &&
          !catBlob.includes('fan') &&
          !catBlob.includes('pump') &&
          !catBlob.includes('appliance')) ||
        catBlob.includes(activeCat);

      const qOk =
        !q ||
        String(p?.name || '').toLowerCase().includes(q) ||
        String(p?.brand || '').toLowerCase().includes(q) ||
        String(p?.description || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [invCtx?.items, category, query]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.maxContainer}>
        <View style={styles.topSection}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>
                {t('Products Catalog', 'प्रोडक्ट्स कैटलॉग')}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                {t(
                  "Fans, water pumps, kitchen appliances & electricals — enquire on WhatsApp for today's store price.",
                  'पंखे, वाटर पंप, किचन उपकरण और सामान — आज के रेट के लिए WhatsApp पर पूछें।'
                )}
              </Text>
            </View>

            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: isDark ? colors.card : '#FFFFFF',
                  borderColor: colors.border,
                },
              ]}
            >
              <Search size={16} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t(
                  'Search fans, pumps, mixers...',
                  'पंखे, पंप या मिक्सर खोजें...'
                )}
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
            </View>
          </View>

          <View style={styles.chipsRow}>
            {CATEGORIES.map((c) => {
              const selected = category.toLowerCase() === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setCategory(c.id)}
                  activeOpacity={0.8}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected
                        ? '#2563EB'
                        : isDark
                        ? colors.card
                        : '#FFFFFF',
                      borderColor: selected ? '#2563EB' : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? '#FFFFFF' : colors.textMuted },
                    ]}
                  >
                    {t(c.labelEn, c.labelHi)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.grid}>
          {products.map((prod: any) => {
            const price =
              typeof prod?.sellPricePaise === 'number'
                ? Math.round(prod.sellPricePaise / 100)
                : typeof prod?.pricePaise === 'number'
                ? Math.round(prod.pricePaise / 100)
                : Number(prod?.priceRupees || prod?.price || 0);
            const img = prod?.imageUri || prod?.frontImageUri || '';
            const stockQty =
              typeof prod?.currentStock === 'number' ? prod.currentStock : 1;
            const inStock = stockQty > 0;
            const spec =
              prod?.subtitle ||
              prod?.description ||
              [
                prod?.quality,
                prod?.warrantyMonths ? `${prod.warrantyMonths}M warranty` : null,
              ]
                .filter(Boolean)
                .join(' · ') ||
              t('Available in store', 'स्टोर में उपलब्ध');

            return (
              <View
                key={String(prod?.id || prod?.name)}
                style={[
                  styles.card,
                  {
                    backgroundColor: isDark ? colors.card : '#FFFFFF',
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.cardBody}>
                  <View
                    style={[
                      styles.imgBox,
                      { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                    ]}
                  >
                    {Boolean(img) ? (
                      <Image
                        source={{ uri: img }}
                        style={styles.cardImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <Wrench size={28} color={colors.textMuted} />
                    )}
                  </View>

                  <View style={styles.metaRow}>
                    <Text
                      numberOfLines={1}
                      style={[styles.brandText, { color: colors.textMuted }]}
                    >
                      {[
                        prod?.brand,
                        prod?.customCategory || prod?.category,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                    <View
                      style={[
                        styles.stockTag,
                        {
                          backgroundColor: inStock ? '#DCFCE7' : '#FEF3C7',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.stockTagText,
                          { color: inStock ? '#166534' : '#92400E' },
                        ]}
                      >
                        {inStock
                          ? t('In Stock', 'उपलब्ध')
                          : t('Out of Stock', 'स्टॉक खत्म')}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {prod?.name}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.cardSpec, { color: colors.textMuted }]}
                  >
                    {spec}
                  </Text>
                </View>

                <View
                  style={[styles.cardFooter, { borderTopColor: colors.border }]}
                >
                  <Text style={[styles.priceText, { color: colors.text }]}>
                    {price > 0
                      ? `₹${price.toLocaleString('en-IN')}`
                      : t('Ask rate', 'रेट पूछें')}
                  </Text>

                  <TouchableOpacity
                    onPress={() =>
                      handleEnquire(String(prod?.name || ''), price)
                    }
                    activeOpacity={0.82}
                    style={[
                      styles.waBtn,
                      {
                        backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <MessageCircle size={15} color="#15803D" />
                    <Text style={[styles.waBtnText, { color: colors.text }]}>
                      {t('Enquire on WhatsApp', 'WhatsApp पर पूछें')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  maxContainer: {
    maxWidth: 1216,
    width: '100%',
    alignSelf: 'center',
    gap: 28,
  },
  topSection: {
    gap: 18,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 24,
    flexWrap: 'wrap',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  searchBox: {
    width: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  card: {
    width: '31.8%',
    minWidth: 280,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    justifyContent: 'space-between',
    gap: 16,
  },
  cardBody: {
    gap: 10,
  },
  imgBox: {
    height: 176,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImg: {
    width: '100%',
    height: '100%',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandText: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  stockTag: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stockTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  cardSpec: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  cardFooter: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 10,
  },
  priceText: {
    fontSize: 18,
    fontWeight: '800',
  },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 40,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  waBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
});