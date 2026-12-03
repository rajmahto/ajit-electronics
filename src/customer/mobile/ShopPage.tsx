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
  Lock,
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
import type { CustomerTabKey } from './types/customer.types';

interface Props {
  onNavigateTab?: (tab: CustomerTabKey) => void;
  onOpenOwner?: () => void;
}

export const ShopPage: React.FC<Props> = ({ onOpenOwner }) => {
  const { t } = useLanguage();
  const { colors, theme, isShopOpen } = useTheme() as any;
  const isDark = theme === 'dark';

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = cfg.name || cfg.tradeName || 'AJIT ENTERPRISES';
  const shopPhone: string = cfg.primaryPhone || '';
  const waPhone: string = String(
    cfg.whatsappPhone || shopPhone || ''
  ).replace(/\D/g, '');
  const shopAddress: string = cfg.location || 'Bokaro, Jharkhand';
  const shopHours: string = cfg.workingHours || '9:00 AM - 8:30 PM';
  const openStatus: boolean = typeof isShopOpen === 'boolean' ? isShopOpen : true;

  const openUrlSafe = (url: string, errMsg: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert(errMsg);
    });
  };

  const handleWhatsApp = () => {
    const msg = encodeURIComponent(
      `Hello ${shopName}, I would like to chat on WhatsApp.`
    );
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    openUrlSafe(url, t('Unable to open WhatsApp', 'WhatsApp नहीं खुल सका'));
  };

  const handleMaps = () => {
    if (cfg.googleMapsUrl) {
      openUrlSafe(cfg.googleMapsUrl, t('Unable to open map', 'मैप नहीं खुल सका'));
      return;
    }
    const q = encodeURIComponent(`${shopName}, ${shopAddress}`);
    const url = Platform.select({
      ios: `maps:0,0?q=${q}`,
      android: `geo:0,0?q=${q}`,
      default: `https://www.google.com/maps/search/?api=1&query=${q}`,
    });
    if (url) {
      openUrlSafe(url, t('Unable to open map', 'मैप नहीं खुल सका'));
    }
  };

  const handleSocial = (platformKey: 'instagram' | 'facebook' | 'youtube') => {
    const social = cfg.socialLinks || {};
    const customUrl = social[platformKey];
    const fallbackUrl =
      platformKey === 'instagram'
        ? 'https://instagram.com'
        : platformKey === 'facebook'
        ? 'https://facebook.com'
        : 'https://youtube.com';
    openUrlSafe(
      customUrl || fallbackUrl,
      t('Unable to open link', 'लिंक नहीं खुल सका')
    );
  };

  const handleOwnerEntry = () => {
    if (typeof onOpenOwner === 'function') {
      onOpenOwner();
    } else {
      Alert.alert(
        t('Owner Entry', 'ओनर एंट्री'),
        t(
          'Connect onOpenOwner in App.tsx to open OwnerAuthPage.',
          'App.tsx में onOpenOwner जोड़ें।'
        )
      );
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Shop Details */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? colors.card : '#FFFFFF',
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.shopName, { color: colors.text }]}>
              {shopName.toUpperCase()}
            </Text>
            <Text style={[styles.shopSub, { color: colors.textMuted }]}>
              {t('Electronics Retail & Walk-In Repair', 'इलेक्ट्रॉनिक्स व रिपेयर')}
            </Text>
          </View>

          <View
            style={[
              styles.openPill,
              {
                backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.dot,
                { backgroundColor: openStatus ? '#15803D' : '#B45309' },
              ]}
            />
            <Text style={[styles.openText, { color: colors.textMuted }]}>
              {openStatus ? t('Open', 'खुला है') : t('Closed', 'बंद है')}
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.infoItem}>
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
            ]}
          >
            <MapPin size={16} color="#2563EB" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoLabel, { color: colors.text }]}>
              {t('Address', 'पता')}
            </Text>
            <Text style={[styles.infoVal, { color: colors.textMuted }]}>
              {shopAddress}
            </Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
            ]}
          >
            <Clock size={16} color="#2563EB" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoLabel, { color: colors.text }]}>
              {t('Working Hours', 'समय')}
            </Text>
            <Text style={[styles.infoVal, { color: colors.textMuted }]}>
              {shopHours}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={handleWhatsApp}
          activeOpacity={0.85}
          style={styles.waPrimaryBtn}
        >
          <MessageCircle size={16} color="#FFFFFF" />
          <Text style={styles.waPrimaryText}>
            {t('Chat on WhatsApp Business', 'WhatsApp पर चैट करें')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2. Google Maps & Reviews */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? colors.card : '#FFFFFF',
            borderColor: colors.border,
          },
        ]}
      >
        <View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('Google Maps & Reviews', 'Google Maps व रिव्यू')}
          </Text>
          <Text style={[styles.infoVal, { color: colors.textMuted, marginTop: 2 }]}>
            4.8 ★
          </Text>
        </View>

        <View style={styles.twoBtnRow}>
          <TouchableOpacity
            onPress={handleMaps}
            activeOpacity={0.8}
            style={[
              styles.pillActionBtn,
              {
                backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                borderColor: colors.border,
              },
            ]}
          >
            <Navigation size={15} color="#2563EB" />
            <Text style={[styles.pillActionText, { color: colors.text }]}>
              {t('Directions', 'दिशा')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleMaps}
            activeOpacity={0.8}
            style={[
              styles.pillActionBtn,
              {
                backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                borderColor: colors.border,
              },
            ]}
          >
            <Star size={15} color="#B45309" />
            <Text style={[styles.pillActionText, { color: colors.text }]}>
              {t('Write Review', 'रिव्यू दें')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. Social Media */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? colors.card : '#FFFFFF',
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('Social Media', 'सोशल मीडिया')}
        </Text>

        <View style={styles.socialGrid}>
          <TouchableOpacity
            onPress={() => handleSocial('instagram')}
            activeOpacity={0.8}
            style={[
              styles.socialTile,
              { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
            ]}
          >
            <Film size={18} color="#2563EB" />
            <Text style={[styles.socialLabel, { color: colors.text }]}>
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
            <Text style={[styles.socialLabel, { color: colors.text }]}>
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
            <Text style={[styles.socialLabel, { color: colors.text }]}>
              YouTube
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 4. Owner Entry */}
      <TouchableOpacity
        onPress={handleOwnerEntry}
        activeOpacity={0.8}
        style={styles.ownerEntryBtn}
      >
        <Lock size={14} color={colors.textMuted} />
        <Text style={[styles.ownerEntryText, { color: colors.textMuted }]}>
          {t('Owner Entry', 'ओनर एंट्री')}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 108,
    gap: 20,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  shopName: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
    letterSpacing: -0.15,
  },
  shopSub: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 2,
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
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
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  infoVal: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  waPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    minHeight: 44,
    borderRadius: 999,
    paddingHorizontal: 16,
    gap: 8,
    marginTop: 2,
  },
  waPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  twoBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pillActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 6,
  },
  pillActionText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  socialGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  socialTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 6,
  },
  socialLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  ownerEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  ownerEntryText: {
    fontSize: 12,
    fontWeight: '600',
  },
});