import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  Droplets,
  Fan,
  MessageCircle,
  PlugZap,
  ShoppingBag,
  Wrench,
} from 'lucide-react-native';
import { BUSINESS_CONFIG } from '../../config/business.config';
import { STORE_PRODUCTS } from '../../config/products.data';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import type { CustomerTabKey } from './types/customer.types';

interface Props {
  onNavigateTab: (tab: CustomerTabKey, params?: { category?: string }) => void;
  onOpenProductsMode: (categoryFilter?: string) => void;
}

interface HeroSlide {
  headlineEn: string;
  headlineHi: string;
  sublineEn: string;
  sublineHi: string;
  imageUri?: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    headlineEn: 'Same-day fan & motor repair.',
    headlineHi: 'उसी दिन पंखा और मोटर रिपेयर सेवा।',
    sublineEn: 'Walk in or book a repair token online with a photo.',
    sublineHi: 'दुकान आएं या फोटो के साथ ऑनलाइन रिपेयर टोकन बुक करें।',
    imageUri:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
  },
  {
    headlineEn: '100% Genuine electronics & spare parts.',
    headlineHi: '100% असली इलेक्ट्रॉनिक्स सामान और पार्ट्स।',
    sublineEn: 'Fans, pumps, appliances, wires and spares in stock.',
    sublineHi: 'पंखे, पंप, उपकरण, वायर और स्पेयर पार्ट्स उपलब्ध।',
    imageUri:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80',
  },
  {
    headlineEn: 'Transparent rates & negotiation.',
    headlineHi: 'स्पष्ट रेट और रेट नेगोशिएशन।',
    sublineEn: 'Get notified on new parts and negotiate rates in Track.',
    sublineHi: 'नए पार्ट की सूचना पाएं और Track में रेट तय करें।',
    imageUri:
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80',
  },
];

export const AdPage: React.FC<Props> = ({
  onNavigateTab,
  onOpenProductsMode,
}) => {
  const { t } = useLanguage();
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';

  const [currentSlide, setCurrentSlide] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const translateYAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setInterval(() => {
      handleSlideChange((currentSlide + 1) % HERO_SLIDES.length);
    }, 3200);

    return () => clearInterval(timer);
  }, [currentSlide]);

  const handleSlideChange = (nextIndex: number) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 120,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(translateYAnim, {
        toValue: -6,
        duration: 120,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentSlide(nextIndex);
      translateYAnim.setValue(6);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 320,
          easing: Easing.bezier(0.2, 0, 0, 1),
          useNativeDriver: true,
        }),
        Animated.timing(translateYAnim, {
          toValue: 0,
          duration: 320,
          easing: Easing.bezier(0.2, 0, 0, 1),
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = cfg.name || cfg.tradeName || 'AJIT ENTERPRISES';
  const shopPhone: string = cfg.primaryPhone || '';
  const waPhone: string = cfg.whatsappPhone || shopPhone;

  const openWhatsApp = (msgText?: string) => {
    if (!waPhone) {
      Alert.alert(t('WhatsApp unavailable', 'WhatsApp उपलब्ध नहीं है'));
      return;
    }
    const text =
      msgText || `Hello ${shopName}, I would like to enquire on WhatsApp.`;
    Linking.openURL(
      `https://wa.me/${waPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
        text
      )}`
    ).catch(() => {
      Alert.alert(t('Unable to open WhatsApp', 'WhatsApp नहीं खुल सका'));
    });
  };

  const repairCategories = useMemo(
    () => [
      {
        id: 'fan',
        titleEn: 'Fan',
        titleHi: 'पंखा',
        subEn: 'Ceiling & Stand',
        subHi: 'सीलिंग व स्टैंड',
        Icon: Fan,
      },
      {
        id: 'pump',
        titleEn: 'Pump',
        titleHi: 'पंप',
        subEn: 'Water & Motor',
        subHi: 'पानी व मोटर',
        Icon: Droplets,
      },
      {
        id: 'appliances',
        titleEn: 'Appliances',
        titleHi: 'उपकरण',
        subEn: 'Mixers & Irons',
        subHi: 'मिक्सर व प्रेस',
        Icon: PlugZap,
      },
      {
        id: 'others',
        titleEn: 'Others',
        titleHi: 'अन्य',
        subEn: 'Switches & Spares',
        subHi: 'स्विच व पार्ट्स',
        Icon: Wrench,
      },
    ],
    []
  );

  const featuredProducts = useMemo(() => {
    const list = Array.isArray(STORE_PRODUCTS) ? STORE_PRODUCTS : [];
    return list
      .filter((item: any) => item?.publicVisibility !== false)
      .slice(0, 4);
  }, []);

  const slide = HERO_SLIDES[currentSlide];
  const activeSlideImage = slide?.imageUri || '';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Large Hero Banner with Sliding Image + Headline */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? colors.card : '#FFFFFF',
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.heroMedia}>
          {Boolean(activeSlideImage) ? (
            <Animated.Image
              source={{ uri: activeSlideImage }}
              style={[styles.heroImage, { opacity: fadeAnim }]}
              resizeMode="cover"
            />
          ) : (
            <Animated.View
              style={[
                styles.blankSlideSurface,
                {
                  opacity: fadeAnim,
                  backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                },
              ]}
            />
          )}
        </View>

        <View style={styles.heroContent}>
          <View style={styles.headlineContainer}>
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: translateYAnim }],
              }}
            >
              <Text style={[styles.heroHeadline, { color: colors.text }]}>
                {t(slide.headlineEn, slide.headlineHi)}
              </Text>
              <Text style={[styles.heroSubline, { color: colors.textMuted }]}>
                {t(slide.sublineEn, slide.sublineHi)}
              </Text>
            </Animated.View>
          </View>

          <View style={styles.heroActionRow}>
            <TouchableOpacity
              onPress={() => onOpenProductsMode('all')}
              activeOpacity={0.85}
              style={styles.productsPillBtn}
            >
              <ShoppingBag size={15} color="#FFFFFF" />
              <Text style={styles.productsPillText}>
                {t('Products', 'प्रोडक्ट्स')}
              </Text>
              <ArrowRight size={15} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.dotsRow}>
              {HERO_SLIDES.map((_, idx) => {
                const isActive = currentSlide === idx;
                return (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => handleSlideChange(idx)}
                    activeOpacity={0.75}
                    style={[
                      styles.dot,
                      {
                        width: isActive ? 20 : 6,
                        backgroundColor: isActive
                          ? '#2563EB'
                          : isDark
                          ? '#475569'
                          : '#CBD5E1',
                      },
                    ]}
                  />
                );
              })}
            </View>
          </View>
        </View>
      </View>

      {/* Compact Quick Repair Boxes */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('Quick repair', 'त्वरित रिपेयर')}
          </Text>
          <TouchableOpacity
            onPress={() => onNavigateTab('request')}
            activeOpacity={0.75}
          >
            <Text style={styles.sectionLink}>{t('Book token', 'टोकन लें')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.repairGrid}>
          {repairCategories.map((item) => {
            const IconComp = item.Icon;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => onNavigateTab('request', { category: item.id })}
                activeOpacity={0.82}
                style={[
                  styles.repairCard,
                  {
                    backgroundColor: isDark ? colors.card : '#FFFFFF',
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.repairIconCircle,
                    { backgroundColor: isDark ? '#334155' : '#EFF6FF' },
                  ]}
                >
                  <IconComp size={16} color="#2563EB" />
                </View>
                <View style={styles.repairCardTexts}>
                  <Text
                    numberOfLines={1}
                    style={[styles.repairCardTitle, { color: colors.text }]}
                  >
                    {t(item.titleEn, item.titleHi)}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.repairCardSub, { color: colors.textMuted }]}
                  >
                    {t(item.subEn, item.subHi)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Compact & Elegant Featured in Store */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('Featured in store', 'स्टोर में उपलब्ध')}
          </Text>
          <TouchableOpacity
            onPress={() => onOpenProductsMode('all')}
            activeOpacity={0.75}
          >
            <Text style={styles.sectionLink}>{t('View all', 'सभी देखें')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.productsList}>
          {featuredProducts.map((prod: any) => {
            const priceRupees =
              typeof prod.pricePaise === 'number'
                ? Math.round(prod.pricePaise / 100)
                : Number(prod.priceRupees || prod.price || 0);
            const imgUri = prod.imageUri || prod.frontImageUri || '';

            return (
              <View
                key={String(prod.id)}
                style={[
                  styles.productCard,
                  {
                    backgroundColor: isDark ? colors.card : '#FFFFFF',
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.productLeft}>
                  {Boolean(imgUri) ? (
                    <Image
                      source={{ uri: imgUri }}
                      style={styles.productThumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.productThumb,
                        {
                          backgroundColor: isDark ? '#334155' : '#F1F5F9',
                          alignItems: 'center',
                          justifyContent: 'center',
                        },
                      ]}
                    >
                      <Wrench size={16} color={colors.textMuted} />
                    </View>
                  )}

                  <View style={styles.productInfo}>
                    <Text
                      numberOfLines={1}
                      style={[styles.productName, { color: colors.text }]}
                    >
                      {prod.name}
                    </Text>
                    <View style={styles.priceMetaRow}>
                      {priceRupees > 0 ? (
                        <Text style={styles.productPrice}>
                          ₹{priceRupees.toLocaleString('en-IN')}
                        </Text>
                      ) : (
                        <Text
                          style={[styles.productMeta, { color: colors.textMuted }]}
                        >
                          {t('Ask price', 'रेट पूछें')}
                        </Text>
                      )}
                      {Boolean(prod.brand) && (
                        <Text
                          numberOfLines={1}
                          style={[styles.productMeta, { color: colors.textMuted }]}
                        >
                          · {prod.brand}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() =>
                    openWhatsApp(
                      `Hello ${shopName}, I would like to enquire on WhatsApp about "${prod.name}" (₹${priceRupees}).`
                    )
                  }
                  activeOpacity={0.82}
                  style={styles.productActionBtn}
                >
                  <MessageCircle size={13} color="#FFFFFF" />
                  <Text style={styles.productActionText}>
                    {t('Enquire', 'पूछें')}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 108,
    gap: 20,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 24,
      },
      android: { elevation: 3 },
      default: { boxShadow: '0 8px 32px -8px rgba(15, 23, 42, 0.06)' },
    }),
  },
  heroMedia: {
    height: 236,
    width: '100%',
    position: 'relative',
    backgroundColor: '#F1F5F9',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  blankSlideSurface: {
    width: '100%',
    height: '100%',
  },
  heroContent: {
    padding: 18,
    gap: 14,
  },
  headlineContainer: {
    minHeight: 68,
    justifyContent: 'center',
  },
  heroHeadline: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  heroSubline: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 5,
  },
  heroActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  productsPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#2563EB',
    ...Platform.select({
      ios: {
        shadowColor: '#2563EB',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 14,
      },
      android: { elevation: 4 },
      default: { boxShadow: '0 4px 14px -2px rgba(37, 99, 235, 0.35)' },
    }),
  },
  productsPillText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
    letterSpacing: -0.15,
  },
  sectionLink: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '600',
  },
  repairGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  repairCard: {
    width: '48.8%',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: { elevation: 1 },
      default: { boxShadow: '0 2px 10px -4px rgba(15, 23, 42, 0.04)' },
    }),
  },
  repairIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repairCardTexts: {
    flex: 1,
    gap: 1,
  },
  repairCardTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  repairCardSub: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 14,
  },
  productsList: {
    gap: 8,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: { elevation: 1 },
      default: { boxShadow: '0 2px 10px -4px rgba(15, 23, 42, 0.04)' },
    }),
  },
  productLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  productThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productName: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  priceMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  productMeta: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 14,
  },
  productPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  productActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#15803D',
  },
  productActionText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
});