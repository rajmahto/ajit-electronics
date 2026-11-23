import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Image,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import {
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Navigation,
  Star,
  Camera,
  Share2,
  PlayCircle,
  Languages,
  Sun,
  Moon,
  Send,
  ExternalLink,
} from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useReviews } from '../context/ReviewContext';
import { BUSINESS_CONFIG } from '../config/business.config';

export const InfoPage: React.FC = () => {
  const { t, language, toggleLanguage } = useLanguage();
  const {
    theme,
    toggleTheme,
    colors,
    setRoute,
    isOwnerAuthenticated,
    isShopOpen,
  } = useTheme();
  const { reviews, addReview } = useReviews();

  const [secretTaps, setSecretTaps] = useState(0);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [selectedRating, setSelectedRating] = useState(5);

  const handleBrandSecretTap = () => {
    const next = secretTaps + 1;
    if (next >= 5) {
      setSecretTaps(0);
      setRoute(isOwnerAuthenticated ? 'owner' : 'owner_login');
    } else {
      setSecretTaps(next);
    }
  };

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert(t('Unable to open link', 'लिंक नहीं खुल सका'));
    });
  };

  const openDialer = () => openUrl(`tel:${BUSINESS_CONFIG.primaryPhone}`);

  const openWhatsApp = () => {
    const msg = encodeURIComponent(
      `नमस्ते ${BUSINESS_CONFIG.name}, मुझे दुकान की जानकारी चाहिए।`
    );
    openUrl(`https://wa.me/${BUSINESS_CONFIG.whatsappPhone}?text=${msg}`);
  };

  const handleAddReview = () => {
    if (!reviewerName.trim() || !reviewText.trim()) {
      Alert.alert(
        t('Missing Details', 'जानकारी अधूरी है'),
        t('Please enter your name and review.', 'कृपया अपना नाम और रिव्यू लिखें।')
      );
      return;
    }

    addReview({
      customerName: reviewerName,
      rating: selectedRating,
      comment: reviewText,
    });

    setReviewerName('');
    setReviewText('');
    setSelectedRating(5);

    Alert.alert(
      t('Review Saved', 'रिव्यू जुड़ गया'),
      t(
        'Shown here in Store and ready to post on Google Business.',
        'यह यहाँ स्टोर में दिख रहा है और Google Business पर भी पोस्ट किया जा सकता है।'
      ),
      [
        {
          text: t('Open Google Review', 'Google रिव्यू खोलें'),
          onPress: () => openUrl(BUSINESS_CONFIG.googleMapsUrl),
        },
        { text: 'OK' },
      ]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Shop Name (5-tap secret owner login) & Open/Close Indicator Only */}
      <View
        style={[
          styles.glassCard,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.topRow}>
          <TouchableOpacity onPress={handleBrandSecretTap} activeOpacity={0.9}>
            <Text style={[styles.shopName, { color: colors.text }]}>
              {BUSINESS_CONFIG.name}
            </Text>
            <Text style={[styles.subInfo, { color: colors.textMuted }]}>
              {BUSINESS_CONFIG.primaryPhone}
            </Text>
          </TouchableOpacity>

          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.miniToggle, { borderColor: colors.border }]}
              onPress={toggleLanguage}
            >
              <Languages size={15} color={colors.text} />
              <Text style={[styles.miniToggleText, { color: colors.text }]}>
                {language === 'hi' ? 'EN' : 'हिं'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.miniToggle, { borderColor: colors.border }]}
              onPress={toggleTheme}
            >
              {theme === 'dark' ? (
                <Sun size={15} color="#FFFFFF" />
              ) : (
                <Moon size={15} color="#090D16" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Shop Open / Closed Indicator Only (Red dot when Closed) */}
        <View
          style={[
            styles.statusStrip,
            {
              borderColor: isShopOpen ? colors.border : '#DC2626',
              backgroundColor: isShopOpen
                ? 'rgba(37, 99, 235, 0.05)'
                : 'rgba(220, 38, 38, 0.08)',
            },
          ]}
        >
          <View style={styles.statusLeft}>
            <View
              style={[
                styles.lightDot,
                { backgroundColor: isShopOpen ? '#2563EB' : '#DC2626' },
              ]}
            />
            <Text
              style={[
                styles.statusLabel,
                { color: isShopOpen ? '#2563EB' : '#DC2626' },
              ]}
            >
              {isShopOpen
                ? t('Shop Open', 'दुकान खुली है')
                : t('Shop Closed • Requests Paused', 'दुकान बंद है • रिक्वेस्ट बंद')}
            </Text>
          </View>
        </View>

        <View style={styles.metaLine}>
          <Clock size={15} color={colors.textMuted} />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {BUSINESS_CONFIG.workingHours}
          </Text>
        </View>

        <View style={styles.metaLine}>
          <MapPin size={15} color={colors.textMuted} />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {BUSINESS_CONFIG.location}
          </Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.blueBtn} onPress={openWhatsApp} activeOpacity={0.85}>
            <MessageCircle size={16} color="#FFFFFF" />
            <Text style={styles.whiteBtnText}>WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.blackBtn} onPress={openDialer} activeOpacity={0.85}>
            <Phone size={16} color="#FFFFFF" />
            <Text style={styles.whiteBtnText}>{t('Call Now', 'कॉल करें')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Store Photos */}
      <View
        style={[
          styles.glassCard,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('Store Photos', 'दुकान की तस्वीरें')}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.photoScroll}
        >
          {BUSINESS_CONFIG.storePhotos.map((photo) => (
            <View key={photo.id} style={[styles.photoCard, { borderColor: colors.border }]}>
              <Image source={{ uri: photo.uri }} style={styles.photoImg} resizeMode="cover" />
              <Text style={[styles.photoCaption, { color: colors.text }]}>
                {t(photo.titleEn, photo.titleHi)}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 3. Google Maps Direction */}
      <View
        style={[
          styles.glassCard,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('Directions', 'दुकान का रास्ता')}
        </Text>
        <Text style={[styles.metaText, { color: colors.textMuted }]}>
          {BUSINESS_CONFIG.location}
        </Text>
        <TouchableOpacity
          style={styles.blueBtn}
          onPress={() => openUrl(BUSINESS_CONFIG.googleMapsUrl)}
          activeOpacity={0.85}
        >
          <Navigation size={16} color="#FFFFFF" />
          <Text style={styles.whiteBtnText}>
            {t('Open in Google Maps', 'Google Maps खोलें')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 4. Social Media (Clean Icons Only) */}
      <View
        style={[
          styles.glassCard,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('Social', 'सोशल लिंक')}
        </Text>

        <View style={styles.socialIconsRow}>
          <TouchableOpacity
            style={[styles.socialIconBtn, { borderColor: colors.border }]}
            onPress={() => openUrl(BUSINESS_CONFIG.socialLinks.instagram)}
            activeOpacity={0.8}
          >
            <Camera size={22} color="#2563EB" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.socialIconBtn, { borderColor: colors.border }]}
            onPress={() => openUrl(BUSINESS_CONFIG.socialLinks.facebook)}
            activeOpacity={0.8}
          >
            <Share2 size={22} color="#2563EB" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.socialIconBtn, { borderColor: colors.border }]}
            onPress={() => openUrl(BUSINESS_CONFIG.socialLinks.youtube)}
            activeOpacity={0.8}
          >
            <PlayCircle size={22} color="#2563EB" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 5. Customer Reviews & Google Business Link */}
      <View
        style={[
          styles.glassCard,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.reviewTopBar}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('Reviews', 'रिव्यू')} ({reviews.length})
          </Text>

          <TouchableOpacity
            style={styles.googleLinkRow}
            onPress={() => openUrl(BUSINESS_CONFIG.googleMapsUrl)}
          >
            <Text style={styles.googleLinkText}>Google</Text>
            <ExternalLink size={13} color="#2563EB" />
          </TouchableOpacity>
        </View>

        <View style={styles.reviewsList}>
          {reviews.map((rev) => (
            <View
              key={rev.id}
              style={[styles.reviewItem, { borderColor: colors.border }]}
            >
              <View style={styles.reviewHeader}>
                <Text style={[styles.reviewerName, { color: colors.text }]}>
                  {rev.customerName}
                </Text>
                <View style={styles.starsRow}>
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} size={13} color="#2563EB" fill="#2563EB" />
                  ))}
                </View>
              </View>
              <Text style={[styles.reviewComment, { color: colors.textMuted }]}>
                {rev.comment}
              </Text>
              <Text style={[styles.reviewDate, { color: colors.textMuted }]}>
                {rev.dateLabel}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.addReviewForm}>
          <Text style={[styles.smallLabel, { color: colors.text }]}>
            {t('Write a Review', 'रिव्यू दें')}
          </Text>

          <View style={styles.ratingPicker}>
            {[1, 2, 3, 4, 5].map((num) => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.starBtn,
                  { borderColor: colors.border },
                  selectedRating === num && styles.starBtnActive,
                ]}
                onPress={() => setSelectedRating(num)}
              >
                <Text
                  style={[
                    styles.starBtnText,
                    { color: selectedRating === num ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {num}★
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder={t('Your name', 'आपका नाम')}
            placeholderTextColor={colors.textMuted}
            value={reviewerName}
            onChangeText={setReviewerName}
          />

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder={t('Share your experience...', 'अपना अनुभव लिखें...')}
            placeholderTextColor={colors.textMuted}
            value={reviewText}
            onChangeText={setReviewText}
          />

          <TouchableOpacity style={styles.blueBtn} onPress={handleAddReview} activeOpacity={0.85}>
            <Send size={15} color="#FFFFFF" />
            <Text style={styles.whiteBtnText}>
              {t('Post Review', 'रिव्यू भेजें')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0px 10px 24px rgba(9, 13, 22, 0.05)',
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 124,
    gap: 20,
  },
  glassCard: {
    padding: 20,
    borderRadius: 26,
    borderWidth: 1,
    gap: 14,
    ...cardShadow,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  shopName: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  subInfo: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  toggleRow: { flexDirection: 'row', gap: 6 },
  miniToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  miniToggleText: { fontSize: 11.5, fontWeight: '700' },
  statusStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  lightDot: { width: 10, height: 10, borderRadius: 5 },
  statusLabel: { fontSize: 12.5, fontWeight: '800' },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontSize: 13, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  blueBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  blackBtn: {
    flex: 1,
    backgroundColor: '#090D16',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  whiteBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  photoScroll: { gap: 12 },
  photoCard: {
    width: 224,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    gap: 8,
    paddingBottom: 10,
  },
  photoImg: { width: '100%', height: 132 },
  photoCaption: { fontSize: 12.5, fontWeight: '700', paddingHorizontal: 12 },
  socialIconsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
  },
  socialIconBtn: {
    flex: 1,
    height: 54,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  googleLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  googleLinkText: { color: '#2563EB', fontSize: 12.5, fontWeight: '700' },
  reviewsList: { gap: 10 },
  reviewItem: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 5,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewerName: { fontSize: 13.5, fontWeight: '700' },
  starsRow: { flexDirection: 'row', gap: 2 },
  reviewComment: { fontSize: 12.5, lineHeight: 18 },
  reviewDate: { fontSize: 11 },
  addReviewForm: { gap: 10, marginTop: 6 },
  smallLabel: { fontSize: 13.5, fontWeight: '700' },
  ratingPicker: { flexDirection: 'row', gap: 8 },
  starBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  starBtnActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  starBtnText: { fontSize: 12, fontWeight: '700' },
  input: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13.5,
    fontWeight: '600',
  },
});