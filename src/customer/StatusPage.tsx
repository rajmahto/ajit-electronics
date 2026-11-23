import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Image,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { Search, CheckCircle2, Star } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useRepair } from '../context/RepairContext';
import { useReviews } from '../context/ReviewContext';
import { BUSINESS_CONFIG } from '../config/business.config';

export const StatusPage: React.FC = () => {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const { pendingRequests, acceptedRequests, acceptRequest } = useRepair();
  const { addReview } = useReviews();

  const [query, setQuery] = useState('');
  const [completedIds, setCompletedIds] = useState<string[]>(['demo-1']);
  const [reviewingToken, setReviewingToken] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const markCompleted = (id: string) => {
    setCompletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleSubmitCompletionReview = (token: string, customerName: string) => {
    if (!comment.trim()) {
      Alert.alert(
        t('Review Required', 'रिव्यू लिखें'),
        t('Please write a short review.', 'कृपया छोटा सा रिव्यू लिखें।')
      );
      return;
    }

    addReview({
      customerName,
      rating,
      comment,
      token,
    });

    setComment('');
    setRating(5);
    setReviewingToken(null);

    Alert.alert(
      t('Review Added', 'रिव्यू जुड़ गया'),
      t(
        'Your review is now visible in Store & linked for Google Business.',
        'आपका रिव्यू स्टोर में दिख रहा है और Google Business के लिए तैयार है।'
      ),
      [
        {
          text: t('Google Business', 'Google Business'),
          onPress: () => Linking.openURL(BUSINESS_CONFIG.googleMapsUrl),
        },
        { text: 'OK' },
      ]
    );
  };

  const visibleList = acceptedRequests.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.token.toLowerCase().includes(q) ||
      item.customerName.toLowerCase().includes(q) ||
      item.phone.toLowerCase().includes(q) ||
      item.itemType.toLowerCase().includes(q)
    );
  });

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerBlock}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>
          {t('Repair Status', 'रिपेयर स्टेटस')}
        </Text>
        <Text style={[styles.pageSub, { color: colors.textMuted }]}>
          {t(
            'Track accepted items. Leave a review once repair/item handover is complete.',
            'स्वीकृत आइटम देखें। काम पूरा होने के बाद यहाँ से रिव्यू दें।'
          )}
        </Text>
      </View>

      {pendingRequests.length > 0 && (
        <View
          style={[
            styles.pendingBox,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          <Text style={[styles.pendingTitle, { color: colors.text }]}>
            {t('Pending Approval', 'स्वीकृति का इंतज़ार')} ({pendingRequests.length})
          </Text>
          {pendingRequests.map((req) => (
            <View key={req.id} style={styles.pendingRow}>
              <View style={styles.pendingInfo}>
                <Text style={[styles.pendingName, { color: colors.text }]}>
                  {req.customerName} • {req.token}
                </Text>
                <Text style={[styles.pendingSub, { color: colors.textMuted }]}>
                  {req.itemType} • {req.phone}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.acceptMiniBtn}
                onPress={() => acceptRequest(req.id)}
              >
                <Text style={styles.acceptMiniText}>
                  {t('Accept', 'स्वीकारें')}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Search size={18} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder={t('Search name, token or phone...', 'नाम, टोकन या नंबर खोजें...')}
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {visibleList.length === 0 ? (
        <View
          style={[
            styles.glassBox,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {t('No accepted repairs found.', 'कोई स्वीकृत रिपेयर नहीं मिली।')}
          </Text>
        </View>
      ) : (
        <View style={styles.listGap}>
          {visibleList.map((item) => {
            const isDone = completedIds.includes(item.id);
            const isWriting = reviewingToken === item.token;

            return (
              <View
                key={item.id}
                style={[
                  styles.glassBox,
                  { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
                ]}
              >
                <View style={styles.topMeta}>
                  <Text style={[styles.tokenText, { color: colors.text }]}>
                    {item.token}
                  </Text>
                  <View style={styles.acceptedBadge}>
                    <CheckCircle2 size={13} color="#FFFFFF" />
                    <Text style={styles.badgeLabel}>
                      {isDone
                        ? t('Completed', 'पूरा हुआ')
                        : t('Accepted', 'स्वीकृत')}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.customerNameText, { color: colors.text }]}>
                  {item.customerName}
                </Text>

                <Text style={[styles.itemTitle, { color: '#2563EB' }]}>
                  {item.itemType}
                </Text>

                {item.note ? (
                  <Text style={[styles.noteText, { color: colors.textMuted }]}>
                    {item.note}
                  </Text>
                ) : null}

                {item.photoUri ? (
                  <Image
                    source={{ uri: item.photoUri }}
                    style={styles.uploadedPhoto}
                    resizeMode="cover"
                  />
                ) : null}

                <Text style={[styles.phoneMeta, { color: colors.textMuted }]}>
                  {item.phone} • {item.createdAt}
                </Text>

                {!isDone ? (
                  <TouchableOpacity
                    style={[styles.completeBtn, { borderColor: colors.border }]}
                    onPress={() => markCompleted(item.id)}
                  >
                    <Text style={[styles.completeBtnText, { color: colors.text }]}>
                      {t('Mark Repair / Handover Complete', 'काम पूरा हुआ मार्क करें')}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.reviewSection}>
                    {!isWriting ? (
                      <TouchableOpacity
                        style={styles.reviewOpenBtn}
                        onPress={() => setReviewingToken(item.token)}
                      >
                        <Star size={15} color="#FFFFFF" />
                        <Text style={styles.reviewOpenText}>
                          {t('Leave Review', 'रिव्यू दें')}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.reviewForm}>
                        <View style={styles.starsRow}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <TouchableOpacity
                              key={n}
                              style={[
                                styles.ratePill,
                                { borderColor: colors.border },
                                rating === n && styles.ratePillActive,
                              ]}
                              onPress={() => setRating(n)}
                            >
                              <Text
                                style={[
                                  styles.ratePillText,
                                  { color: rating === n ? '#FFFFFF' : colors.text },
                                ]}
                              >
                                {n}★
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>

                        <TextInput
                          style={[
                            styles.reviewInput,
                            {
                              backgroundColor: colors.background,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          placeholder={t('Write your review...', 'अपना रिव्यू लिखें...')}
                          placeholderTextColor={colors.textMuted}
                          value={comment}
                          onChangeText={setComment}
                        />

                        <TouchableOpacity
                          style={styles.reviewOpenBtn}
                          onPress={() =>
                            handleSubmitCompletionReview(item.token, item.customerName)
                          }
                        >
                          <Text style={styles.reviewOpenText}>
                            {t('Submit Review', 'रिव्यू भेजें')}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0px 8px 20px rgba(9, 13, 22, 0.05)',
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 120,
    gap: 18,
  },
  headerBlock: { gap: 6 },
  pageTitle: { fontSize: 22, fontWeight: '800' },
  pageSub: { fontSize: 13, lineHeight: 19 },
  pendingBox: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    gap: 10,
    ...cardShadow,
  },
  pendingTitle: { fontSize: 13.5, fontWeight: '800' },
  pendingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  pendingInfo: { flex: 1 },
  pendingName: { fontSize: 13, fontWeight: '700' },
  pendingSub: { fontSize: 11.5 },
  acceptMiniBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  acceptMiniText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    ...cardShadow,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600' },
  listGap: { gap: 16 },
  glassBox: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    gap: 8,
    ...cardShadow,
  },
  topMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tokenText: { fontSize: 15, fontWeight: '800' },
  acceptedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeLabel: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  customerNameText: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  itemTitle: { fontSize: 13.5, fontWeight: '700' },
  noteText: { fontSize: 13, lineHeight: 18 },
  uploadedPhoto: {
    width: '100%',
    height: 185,
    borderRadius: 16,
    marginTop: 6,
  },
  phoneMeta: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  completeBtn: {
    marginTop: 8,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  completeBtnText: { fontSize: 12.5, fontWeight: '700' },
  reviewSection: { marginTop: 8 },
  reviewOpenBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 11,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  reviewOpenText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  reviewForm: { gap: 10 },
  starsRow: { flexDirection: 'row', gap: 6 },
  ratePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  ratePillActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  ratePillText: { fontSize: 12, fontWeight: '700' },
  reviewInput: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyText: { fontSize: 13, textAlign: 'center', paddingVertical: 10 },
});