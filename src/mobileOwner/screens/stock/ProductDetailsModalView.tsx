import React, { useState } from 'react';
import {
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Edit3, History, PlusCircle, X } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  visible: boolean;
  tokens: MobileThemeTokens;
  product: any | null;
  onClose: () => void;
  onEditProduct: (product: any) => void;
  onOpenAdjustStock: (product: any) => void;
  onOpenHistory: (product: any) => void;
}

export const ProductDetailsModalView: React.FC<Props> = ({
  visible,
  tokens,
  product,
  onClose,
  onEditProduct,
  onOpenAdjustStock,
  onOpenHistory,
}) => {
  const { t } = useLanguage();
  const [zoomUri, setZoomUri] = useState<string | null>(null);

  if (!product) return null;

  const photoUri = product.imageUri || product.frontImageUri || '';
  const costPaise = Number(product.costPricePaise || 0);
  const sellPaise = Number(product.sellPricePaise || 0);
  const marginPaise = sellPaise - costPaise;
  const stock = Number(product.currentStock || 0);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.root, { backgroundColor: tokens.canvasBg }]}>
        <View
          style={[
            styles.header,
            {
              borderBottomColor: tokens.cardBorder,
              borderBottomWidth: tokens.hairlineWidth,
            },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[styles.title, { color: tokens.textPrimary, flex: 1 }]}
          >
            {product.name}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}
          >
            <X size={18} color={tokens.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Single Product Photo */}
          <DashboardCard tokens={tokens} style={styles.card}>
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t(
                'Product Photo (Tap to Zoom)',
                'प्रोडक्ट फोटो (बड़ा देखने के लिए टैप करें)'
              )}
            </Text>
            {photoUri ? (
              <TouchableOpacity onPress={() => setZoomUri(photoUri)}>
                <Image
                  source={{ uri: photoUri }}
                  style={[styles.photo, { height: 180 }]}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            ) : (
              <View
                style={[
                  styles.noPhoto,
                  { backgroundColor: tokens.subtleBg, height: 150 },
                ]}
              >
                <Text style={[styles.noPhotoText, { color: tokens.textMuted }]}>
                  {t('No Photo Available', 'फोटो उपलब्ध नहीं')}
                </Text>
              </View>
            )}
          </DashboardCard>

          {/* Details & Pricing */}
          <DashboardCard tokens={tokens} style={styles.card}>
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Details & Pricing', 'विवरण व कीमत')}
            </Text>

            <View style={styles.kvRow}>
              <Text style={[styles.k, { color: tokens.textMuted }]}>
                {t('Brand', 'कंपनी')}
              </Text>
              <Text style={[styles.v, { color: tokens.textPrimary }]}>
                {product.brand || 'Generic'}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={[styles.k, { color: tokens.textMuted }]}>
                {t('Category', 'श्रेणी')}
              </Text>
              <Text style={[styles.v, { color: tokens.textPrimary }]}>
                {product.category}
              </Text>
            </View>
            {Boolean(product.modelOrVariant) && (
              <View style={styles.kvRow}>
                <Text style={[styles.k, { color: tokens.textMuted }]}>
                  {t('Model', 'मॉडल')}
                </Text>
                <Text style={[styles.v, { color: tokens.textPrimary }]}>
                  {product.modelOrVariant}
                </Text>
              </View>
            )}
            <View style={styles.kvRow}>
              <Text style={[styles.k, { color: tokens.textMuted }]}>
                {t('Available Stock', 'उपलब्ध स्टॉक')}
              </Text>
              <Text style={[styles.v, { color: tokens.accent }]}>
                {stock} {product.unit || 'pcs'}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={[styles.k, { color: tokens.textMuted }]}>
                {t('Cost Price', 'खरीद रेट')}
              </Text>
              <Text style={[styles.v, { color: tokens.textPrimary }]}>
                {formatRupees(costPaise, true)}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={[styles.k, { color: tokens.textMuted }]}>
                {t('Selling Price', 'बिक्री रेट')}
              </Text>
              <Text style={[styles.v, { color: tokens.textPrimary }]}>
                {formatRupees(sellPaise, true)}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={[styles.k, { color: tokens.textMuted }]}>
                {t('Unit Margin', 'मार्जिन')}
              </Text>
              <Text
                style={[
                  styles.v,
                  { color: marginPaise >= 0 ? '#059669' : '#DC2626' },
                ]}
              >
                {formatRupees(marginPaise, true)}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={[styles.k, { color: tokens.textMuted }]}>
                {t('Warranty', 'वारंटी')}
              </Text>
              <Text style={[styles.v, { color: tokens.textPrimary }]}>
                {Number(product.warrantyMonths || 0)} {t('Months', 'माह')}
              </Text>
            </View>
          </DashboardCard>

          <View style={styles.actionsStack}>
            <TouchableOpacity
              onPress={() => onOpenAdjustStock(product)}
              style={[styles.primaryBtn, { backgroundColor: tokens.accent }]}
            >
              <PlusCircle size={17} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {t('Add / Adjust Stock', 'स्टॉक जोड़ें / बदलें')}
              </Text>
            </TouchableOpacity>

            <View style={styles.row2}>
              <TouchableOpacity
                onPress={() => onEditProduct(product)}
                style={[
                  styles.secBtn,
                  {
                    backgroundColor: tokens.cardBg,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              >
                <Edit3 size={16} color={tokens.textPrimary} />
                <Text style={[styles.secBtnText, { color: tokens.textPrimary }]}>
                  {t('Edit Product', 'बदलें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onOpenHistory(product)}
                style={[
                  styles.secBtn,
                  {
                    backgroundColor: tokens.cardBg,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              >
                <History size={16} color={tokens.textPrimary} />
                <Text style={[styles.secBtnText, { color: tokens.textPrimary }]}>
                  {t('Stock History', 'हिस्ट्री')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <Modal
          visible={Boolean(zoomUri)}
          transparent
          animationType="fade"
          onRequestClose={() => setZoomUri(null)}
        >
          <View style={styles.zoomOverlay}>
            <TouchableOpacity
              style={styles.zoomClose}
              onPress={() => setZoomUri(null)}
            >
              <X size={24} color="#FFFFFF" />
            </TouchableOpacity>
            {zoomUri ? (
              <Image
                source={{ uri: zoomUri }}
                style={styles.zoomImg}
                resizeMode="contain"
              />
            ) : null}
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 10,
  },
  title: { fontSize: 18, fontWeight: '800' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 18, gap: 14, paddingBottom: 40 },
  card: { padding: 14, gap: 10 },
  secTitle: { fontSize: 14.5, fontWeight: '800' },
  photo: { width: '100%', borderRadius: 12 },
  noPhoto: {
    width: '100%',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPhotoText: { fontSize: 11.5, fontWeight: '600' },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  k: { fontSize: 12.5, fontWeight: '500' },
  v: { fontSize: 13, fontWeight: '700' },
  actionsStack: { gap: 10 },
  primaryBtn: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  row2: { flexDirection: 'row', gap: 10 },
  secBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secBtnText: { fontSize: 13, fontWeight: '700' },
  zoomOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  zoomClose: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  zoomImg: { width: '100%', height: '75%' },
});