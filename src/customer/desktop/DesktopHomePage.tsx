import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  Linking,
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
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Wrench,
} from 'lucide-react-native';
import { BUSINESS_CONFIG } from '../../config/business.config';
import { STORE_PRODUCTS } from '../../config/products.data';
import { useInventory } from '../../context/InventoryContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import type { DesktopTabKey, RepairCategoryKey } from './types/desktop.types';

interface Props {
  onNavigateTab: (
    tab: DesktopTabKey,
    params?: { category?: RepairCategoryKey | string }
  ) => void;
}

const SLIDES = [
  {
    badgeEn: 'SAME-DAY COUNTER SERVICE',
    badgeHi: 'उसी दिन काउंटर रिपेयर',
    headlineEn: 'Same-day fan, pump & appliance repair.',
    headlineHi: 'उसी दिन पंखा, पंप और उपकरण रिपेयर सेवा।',
    sublineEn:
      'Walk in at our shop or generate a repair token online with a photo — track parts and negotiate rates live.',
    sublineHi:
      'दुकान आएं या फोटो के साथ ऑनलाइन रिपेयर टोकन बनाएं — नए पार्ट व रेट पर लाइव बात करें।',
    captionTitleEn: 'Genuine Spares & Copper Winding',
    captionTitleHi: 'असली पार्ट्स व कॉपर वाइंडिंग',
    captionSubEn: 'Capacitors, bearings, pump seals & rewinding',
    captionSubHi: 'कैपेसिटर, बेयरिंग, पंप सील व वाइंडिंग',
    imageUri:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80',
  },
  {
    badgeEn: 'VERIFIED STORE STOCK',
    badgeHi: 'भरोसेमंद स्टोर स्टॉक',
    headlineEn: '100% Genuine electronics & spare parts.',
    headlineHi: '100% असली इलेक्ट्रॉनिक्स सामान और पार्ट्स।',
    sublineEn:
      'Fans, water pumps, switches, LED lights and electrical spares at honest local shop rates.',
    sublineHi:
      'पंखे, वाटर पंप, स्विच, LED लाइट्स और स्पेयर पार्ट्स सही दुकान रेट पर।',
    captionTitleEn: 'Ready Counter Stock',
    captionTitleHi: 'दुकान में तैयार स्टॉक',
    captionSubEn: 'Direct WhatsApp enquiry for today’s availability',
    captionSubHi: 'आज के स्टॉक व रेट के लिए सीधा WhatsApp',
    imageUri:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
  },
  {
    badgeEn: 'TRANSPARENT TRACKING',
    badgeHi: 'स्पष्ट रिपेयर ट्रैकिंग',
    headlineEn: 'New part alerts & rate negotiation.',
    headlineHi: 'नए पार्ट की सूचना और रेट नेगोशिएशन।',
    sublineEn:
      'See every part added by the technician, propose your rate in ₹, and confirm before work finishes.',
    sublineHi:
      'जोड़ा गया पार्ट देखें, अपना रेट (₹) बताएं और काम पूरा होने से पहले रेट पक्का करें।',
    captionTitleEn: 'Live Token & Rate Sync',
    captionTitleHi: 'लाइव टोकन व रेट सिंक',
    captionSubEn: 'Synced directly with our repair counter desk',
    captionSubHi: 'हमारे रिपेयर काउंटर से सीधा जुड़ा',
    imageUri:
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80',
  },
];

export const DesktopHomePage: React.FC<Props> = ({ onNavigateTab }) => {
  const { t } = useLanguage();
  const { colors, theme } = useTheme();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const isDark = theme === 'dark';

  const [slideIdx, setSlideIdx] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setInterval(() => {
      changeSlide((slideIdx + 1) % SLIDES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [slideIdx]);

  const changeSlide = (next: number) => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 120,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setSlideIdx(next);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 320,
        easing: Easing.bezier(0.2, 0, 0, 1),
        useNativeDriver: true,
      }).start();
    });
  };

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = cfg.name || cfg.tradeName || 'AJIT ENTERPRISES';
  const waPhone: string = String(
    cfg.whatsappPhone || cfg.primaryPhone || ''
  ).replace(/\D/g, '');

  const openWhatsApp = (message: string) => {
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch(() => {
      Alert.alert(t('Unable to open WhatsApp', 'WhatsApp नहीं खुल सका'));
    });
  };

  const quickRepairItems: {
    id: RepairCategoryKey;
    titleEn: string;
    titleHi: string;
    descEn: string;
    descHi: string;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }[] = useMemo(
    () => [
      {
        id: 'fan',
        titleEn: 'Fan',
        titleHi: 'पंखा',
        descEn: 'Capacitor, bearing & copper winding',
        descHi: 'कैपेसिटर, बेयरिंग व कॉपर वाइंडिंग',
        Icon: Fan,
      },
      {
        id: 'pump',
        titleEn: 'Pump',
        titleHi: 'पंप',
        descEn: 'Motor seal, impeller & rewinding',
        descHi: 'मोटर सील, इम्पेलर व वाइंडिंग',
        Icon: Droplets,
      },
      {
        id: 'appliances',
        titleEn: 'Appliances',
        titleHi: 'उपकरण',
        descEn: 'Mixers, induction cooktops & irons',
        descHi: 'मिक्सर, इंडक्शन व प्रेस',
        Icon: PlugZap,
      },
      {
        id: 'others',
        titleEn: 'Others',
        titleHi: 'अन्य',
        descEn: 'Stabilizers, inverters & switches',
        descHi: 'स्टेबलाइजर, इन्वर्टर व स्विच',
        Icon: Wrench,
      },
    ],
    []
  );

  const featuredProducts = useMemo(() => {
    const sourceList =
      Array.isArray(invCtx?.items) && invCtx.items.length > 0
        ? invCtx.items
        : Array.isArray(STORE_PRODUCTS)
        ? STORE_PRODUCTS
        : [];
    return sourceList
      .filter((p: any) => p?.publicVisibility !== false)
      .slice(0, 4);
  }, [invCtx?.items]);

  const currentSlide = SLIDES[slideIdx];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.maxContainer}>
        {/* Split Hero Showcase */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: isDark ? colors.card : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.heroLeft}>
            <View
              style={[
                styles.heroEyebrow,
                { backgroundColor: isDark ? '#1E3A8A' : '#E0E7FF' },
              ]}
            >
              <ShieldCheck
                size={14}
                color={isDark ? '#DBEAFE' : '#1E3A8A'}
              />
              <Text
                style={[
                  styles.heroEyebrowText,
                  { color: isDark ? '#DBEAFE' : '#1E3A8A' },
                ]}
              >
                {t(currentSlide.badgeEn, currentSlide.badgeHi)}
              </Text>
            </View>

            <Animated.View style={{ opacity: fadeAnim }}>
              <Text style={[styles.heroHeadline, { color: colors.text }]}>
                {t(currentSlide.headlineEn, currentSlide.headlineHi)}
              </Text>
              <Text style={[styles.heroSubline, { color: colors.textMuted }]}>
                {t(currentSlide.sublineEn, currentSlide.sublineHi)}
              </Text>
            </Animated.View>

            <View style={styles.heroCtaRow}>
              <TouchableOpacity
                onPress={() => onNavigateTab('products', { category: 'all' })}
                activeOpacity={0.85}
                style={styles.primaryPillBtn}
              >
                <ShoppingBag size={16} color="#FFFFFF" />
                <Text style={styles.primaryPillText}>
                  {t('Browse Products', 'सामान देखें')}
                </Text>
                <ArrowRight size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onNavigateTab('repair', { category: 'fan' })}
                activeOpacity={0.82}
                style={[
                  styles.secondaryPillBtn,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ticket size={16} color="#2563EB" />
                <Text
                  style={[styles.secondaryPillText, { color: colors.text }]}
                >
                  {t('Get Repair Token', 'रिपेयर टोकन लें')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.dotsRow}>
              {SLIDES.map((_, idx) => {
                const active = idx === slideIdx;
                return (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => changeSlide(idx)}
                    style={[
                      styles.dot,
                      {
                        width: active ? 28 : 8,
                        backgroundColor: active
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

          <View style={styles.heroRight}>
            <Animated.Image
              source={{ uri: currentSlide.imageUri }}
              style={[styles.heroImg, { opacity: fadeAnim }]}
              resizeMode="cover"
            />
            <View
              style={[
                styles.heroCaptionCard,
                {
                  backgroundColor: isDark
                    ? 'rgba(15, 23, 42, 0.90)'
                    : 'rgba(255, 255, 255, 0.92)',
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.captionTitle, { color: colors.text }]}>
                  {t(currentSlide.captionTitleEn, currentSlide.captionTitleHi)}
                </Text>
                <Text style={[styles.captionSub, { color: colors.textMuted }]}>
                  {t(currentSlide.captionSubEn, currentSlide.captionSubHi)}
                </Text>
              </View>
              <View
                style={[
                  styles.estPill,
                  { backgroundColor: isDark ? '#1E3A8A' : '#E0E7FF' },
                ]}
              >
                <Text
                  style={[
                    styles.estText,
                    { color: isDark ? '#DBEAFE' : '#1E3A8A' },
                  ]}
                >
                  Est. 2008
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 4-Column Quick Repair Row */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('Quick Repair', 'त्वरित रिपेयर')}
            </Text>
            <TouchableOpacity onPress={() => onNavigateTab('repair')}>
              <Text style={styles.sectionLink}>
                {t('Generate Token →', 'टोकन बनाएं →')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.quickGrid}>
            {quickRepairItems.map((item) => {
              const IconComp = item.Icon;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() =>
                    onNavigateTab('repair', { category: item.id })
                  }
                  activeOpacity={0.82}
                  style={[
                    styles.quickCard,
                    {
                      backgroundColor: isDark ? colors.card : '#FFFFFF',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                    ]}
                  >
                    <IconComp size={20} color="#2563EB" />
                  </View>
                  <Text style={[styles.quickTitle, { color: colors.text }]}>
                    {t(item.titleEn, item.titleHi)}
                  </Text>
                  <Text style={[styles.quickDesc, { color: colors.textMuted }]}>
                    {t(item.descEn, item.descHi)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Featured in Store (Synced with Inventory) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('Featured in Store', 'स्टोर में उपलब्ध')}
            </Text>
            <TouchableOpacity
              onPress={() => onNavigateTab('products', { category: 'all' })}
            >
              <Text style={styles.sectionLink}>
                {t('View Full Catalog →', 'पूरा कैटलॉग देखें →')}
              </Text>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.featuredBox,
              {
                backgroundColor: isDark ? colors.card : '#FFFFFF',
                borderColor: colors.border,
              },
            ]}
          >
            {featuredProducts.map((prod: any, index: number) => {
              const price =
                typeof prod?.sellPricePaise === 'number'
                  ? Math.round(prod.sellPricePaise / 100)
                  : typeof prod?.pricePaise === 'number'
                  ? Math.round(prod.pricePaise / 100)
                  : Number(prod?.priceRupees || prod?.price || 0);
              const thumb = prod?.imageUri || prod?.frontImageUri || '';
              const stockCount =
                typeof prod?.currentStock === 'number'
                  ? prod.currentStock
                  : null;

              return (
                <View
                  key={String(prod?.id || prod?.name)}
                  style={[
                    styles.featuredRow,
                    index < featuredProducts.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.featuredLeft}>
                    {Boolean(thumb) ? (
                      <Image
                        source={{ uri: thumb }}
                        style={styles.featuredThumb}
                        resizeMode="cover"
                      />
                    ) : (
                      <View
                        style={[
                          styles.featuredThumb,
                          styles.thumbCenter,
                          { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                        ]}
                      >
                        <Wrench size={18} color={colors.textMuted} />
                      </View>
                    )}

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.featuredMeta, { color: colors.textMuted }]}
                      >
                        {[
                          prod?.brand,
                          prod?.customCategory || prod?.category,
                          stockCount !== null
                            ? stockCount > 0
                              ? `${stockCount} ${prod?.unit || 'pc'} in stock`
                              : 'Out of stock'
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                      <Text
                        style={[styles.featuredName, { color: colors.text }]}
                      >
                        {prod?.name}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.featuredRight}>
                    <Text style={[styles.featuredPrice, { color: colors.text }]}>
                      {price > 0
                        ? `₹${price.toLocaleString('en-IN')}`
                        : t('Ask rate', 'रेट पूछें')}
                    </Text>

                    <TouchableOpacity
                      onPress={() =>
                        openWhatsApp(
                          `Hi ${shopName}, I want to enquire on WhatsApp about ${prod?.name} (₹${price})`
                        )
                      }
                      activeOpacity={0.82}
                      style={[
                        styles.enquireBtn,
                        {
                          backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <MessageCircle size={15} color="#15803D" />
                      <Text
                        style={[styles.enquireText, { color: colors.text }]}
                      >
                        {t('Enquire on WhatsApp', 'WhatsApp पर पूछें')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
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
    gap: 44,
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
    flexWrap: 'wrap',
  },
  heroLeft: {
    flex: 1,
    minWidth: 360,
    gap: 18,
  },
  heroEyebrow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroEyebrowText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  heroHeadline: {
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  heroSubline: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
  },
  heroCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flexWrap: 'wrap',
  },
  primaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  primaryPillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  secondaryPillText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  heroRight: {
    flex: 1,
    minWidth: 340,
    height: 350,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroCaptionCard: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  captionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  captionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  estPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  estText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionBlock: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  sectionLink: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 18,
    flexWrap: 'wrap',
  },
  quickCard: {
    flex: 1,
    minWidth: 220,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  quickDesc: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  featuredBox: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  featuredRow: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    flexWrap: 'wrap',
  },
  featuredLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
    minWidth: 260,
  },
  featuredThumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  thumbCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredMeta: {
    fontSize: 11,
    fontWeight: '600',
  },
  featuredName: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  featuredRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  featuredPrice: {
    fontSize: 16,
    fontWeight: '800',
  },
  enquireBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  enquireText: {
    fontSize: 12,
    fontWeight: '600',
  },
});