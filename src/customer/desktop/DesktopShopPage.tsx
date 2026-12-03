import React from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Clock,
  Film,
  MapPin,
  MessageCircle,
  Navigation,
  Share2,
  Star,
  Tv,
} from 'lucide-react-native';
import { BUSINESS_CONFIG } from '../../config/business.config';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  onOpenOwner?: () => void;
}

export const DesktopShopPage: React.FC<Props> = () => {
  const { t } = useLanguage();
  const { colors, theme, isShopOpen } = useTheme() as any;
  const isDark = theme === 'dark';

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = String(
    cfg.name || cfg.tradeName || 'AJIT ENTERPRISES'
  ).toUpperCase();
  const waPhone: string = String(
    cfg.whatsappPhone || cfg.primaryPhone || ''
  ).replace(/\D/g, '');
  const address: string = cfg.location || 'Bokaro, Jharkhand';
  const hours: string = cfg.workingHours || '9:00 AM - 8:30 PM';
  const openNow: boolean = typeof isShopOpen === 'boolean' ? isShopOpen : true;

  const openExternal = (url: string, errText: string) => {
    Linking.openURL(url).catch(() => Alert.alert(errText));
  };

  const handleWhatsApp = () => {
    const msg = encodeURIComponent(
      `Hello ${shopName}, I would like to chat on WhatsApp Business.`
    );
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    openExternal(url, t('Unable to open WhatsApp', 'WhatsApp नहीं खुल सका'));
  };

  const handleMaps = () => {
    if (cfg.googleMapsUrl) {
      openExternal(cfg.googleMapsUrl, t('Unable to open map', 'मैप नहीं खुल सका'));
      return;
    }
    const q = encodeURIComponent(`${shopName}, ${address}`);
    const url = Platform.select({
      ios: `maps:0,0?q=${q}`,
      android: `geo:0,0?q=${q}`,
      default: `https://www.google.com/maps/search/?api=1&query=${q}`,
    });
    if (url) {
      openExternal(url, t('Unable to open map', 'मैप नहीं खुल सका'));
    }
  };

  const handleSocial = (platform: 'instagram' | 'facebook' | 'youtube') => {
    const links = cfg.socialLinks || {};
    const fallback =
      platform === 'instagram'
        ? 'https://instagram.com'
        : platform === 'facebook'
        ? 'https://facebook.com'
        : 'https://youtube.com';
    openExternal(
      links[platform] || fallback,
      t('Unable to open link', 'लिंक नहीं खुल सका')
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.maxContainer}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('Shop Info', 'दुकान की जानकारी')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {t(
              'Visit our store, check working hours, directions, reviews, or connect on WhatsApp Business.',
              'दुकान का पता, समय, दिशा, रिव्यू देखें या WhatsApp Business पर संपर्क करें।'
            )}
          </Text>
        </View>

        <View style={styles.columnsRow}>
          {/* Left Card: Shop Address, Hours & WhatsApp */}
          <View
            style={[
              styles.mainCard,
              {
                backgroundColor: isDark ? colors.card : '#FFFFFF',
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[styles.cardTop, { borderBottomColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.shopTitle, { color: colors.text }]}>
                  {shopName}
                </Text>
                <Text style={[styles.shopSub, { color: colors.textMuted }]}>
                  {t(
                    'Fans, Pumps & Appliances Sales & Walk-In Repair',
                    'पंखे, पंप और उपकरण बिक्री व रिपेयर'
                  )}
                </Text>
              </View>

              <View
                style={[
                  styles.openPill,
                  { backgroundColor: openNow ? '#DCFCE7' : '#FEF3C7' },
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: openNow ? '#15803D' : '#B45309' },
                  ]}
                />
                <Text
                  style={[
                    styles.openText,
                    { color: openNow ? '#166534' : '#92400E' },
                  ]}
                >
                  {openNow ? t('Open Now', 'खुला है') : t('Closed', 'बंद है')}
                </Text>
              </View>
            </View>

            <View style={styles.infoGrid}>
              <View style={styles.infoBlock}>
                <View
                  style={[
                    styles.iconBadge,
                    { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                  ]}
                >
                  <MapPin size={18} color="#2563EB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.infoLabel, { color: colors.text }]}>
                    {t('Shop Address', 'दुकान का पता')}
                  </Text>
                  <Text style={[styles.infoVal, { color: colors.textMuted }]}>
                    {address}
                  </Text>
                </View>
              </View>

              <View style={styles.infoBlock}>
                <View
                  style={[
                    styles.iconBadge,
                    { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                  ]}
                >
                  <Clock size={18} color="#2563EB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.infoLabel, { color: colors.text }]}>
                    {t('Working Hours', 'खुलने का समय')}
                  </Text>
                  <Text style={[styles.infoVal, { color: colors.textMuted }]}>
                    {hours}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleWhatsApp}
              activeOpacity={0.85}
              style={styles.waCta}
            >
              <MessageCircle size={18} color="#FFFFFF" />
              <Text style={styles.waCtaText}>
                {t('Chat on WhatsApp Business', 'WhatsApp पर चैट करें')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Right Column: Google Maps & Reviews + Social Media */}
          <View style={styles.sideCol}>
            <View
              style={[
                styles.sideCard,
                {
                  backgroundColor: isDark ? colors.card : '#FFFFFF',
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.sideTop}>
                <View>
                  <Text style={[styles.sideTitle, { color: colors.text }]}>
                    {t('Google Maps & Reviews', 'Google Maps व रिव्यू')}
                  </Text>
                  <Text style={[styles.infoVal, { color: colors.textMuted }]}>
                    4.8 ★
                  </Text>
                </View>
                <View style={styles.ratingBadge}>
                  <Text style={styles.ratingBadgeText}>4.8 ★</Text>
                </View>
              </View>

              <View style={styles.twoBtns}>
                <TouchableOpacity
                  onPress={handleMaps}
                  activeOpacity={0.8}
                  style={[
                    styles.actionPill,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Navigation size={15} color="#2563EB" />
                  <Text style={[styles.actionPillText, { color: colors.text }]}>
                    {t('Directions', 'दिशा')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleMaps}
                  activeOpacity={0.8}
                  style={[
                    styles.actionPill,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Star size={15} color="#B45309" />
                  <Text style={[styles.actionPillText, { color: colors.text }]}>
                    {t('Write Review', 'रिव्यू दें')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View
              style={[
                styles.sideCard,
                {
                  backgroundColor: isDark ? colors.card : '#FFFFFF',
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.sideTitle, { color: colors.text }]}>
                {t('Social Media', 'सोशल मीडिया')}
              </Text>

              <View style={styles.socialRow}>
                <TouchableOpacity
                  onPress={() => handleSocial('instagram')}
                  activeOpacity={0.8}
                  style={[
                    styles.socialTile,
                    { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                  ]}
                >
                  <Film size={18} color="#2563EB" />
                  <Text style={[styles.socialText, { color: colors.text }]}>
                    Instagram
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleSocial('facebook')}
                  activeOpacity={0.8}
                  style={[
                    styles.socialTile,
                    { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                  ]}
                >
                  <Share2 size={18} color="#2563EB" />
                  <Text style={[styles.socialText, { color: colors.text }]}>
                    Facebook
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleSocial('youtube')}
                  activeOpacity={0.8}
                  style={[
                    styles.socialTile,
                    { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                  ]}
                >
                  <Tv size={18} color="#2563EB" />
                  <Text style={[styles.socialText, { color: colors.text }]}>
                    YouTube
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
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
    gap: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 28,
    flexWrap: 'wrap',
  },
  mainCard: {
    flex: 1.4,
    minWidth: 380,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    gap: 24,
  },
  sideCol: {
    flex: 1,
    minWidth: 300,
    gap: 20,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    paddingBottom: 18,
    borderBottomWidth: 1,
  },
  shopTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  shopSub: {
    fontSize: 13.5,
    marginTop: 4,
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  openText: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 20,
    flexWrap: 'wrap',
  },
  infoBlock: {
    flex: 1,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoVal: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 2,
  },
  waCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#15803D',
    minHeight: 46,
    borderRadius: 999,
    paddingHorizontal: 20,
  },
  waCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  sideCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    gap: 16,
  },
  sideTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sideTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  ratingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingBadgeText: {
    color: '#92400E',
    fontSize: 15,
    fontWeight: '700',
  },
  twoBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  actionPillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  socialRow: {
    flexDirection: 'row',
    gap: 10,
  },
  socialTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 6,
  },
  socialText: {
    fontSize: 12,
    fontWeight: '600',
  },
});