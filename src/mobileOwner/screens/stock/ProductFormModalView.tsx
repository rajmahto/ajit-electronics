import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { ProductImagePairPicker } from './ProductImagePairPicker';
import { DEFAULT_SHOP_CATEGORIES, type ProductFormDraft } from './types';
import type { MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  visible: boolean;
  mode: 'add' | 'edit';
  tokens: MobileThemeTokens;
  initialDraft: ProductFormDraft;
  availableCategories: string[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (draft: ProductFormDraft) => Promise<void> | void;
}

export const ProductFormModalView: React.FC<Props> = ({
  visible,
  mode,
  tokens,
  initialDraft,
  availableCategories,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { t } = useLanguage();
  const scrollRef = useRef<any>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [draft, setDraft] = useState<ProductFormDraft>(initialDraft);

  useEffect(() => {
    setDraft(initialDraft);
  }, [initialDraft, visible]);

  useEffect(() => {
    const showEv =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEv, (e) =>
      setKeyboardHeight(e?.endCoordinates?.height || 0)
    );
    const s2 = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const categories = Array.from(
    new Set([
      ...DEFAULT_SHOP_CATEGORIES,
      ...availableCategories.filter(Boolean),
      'Custom',
    ])
  );

  const costNum = parseFloat(draft.costPriceRupees || '0') || 0;
  const sellNum = parseFloat(draft.sellPriceRupees || '0') || 0;
  const marginRupees = sellNum - costNum;

  const liftTo = (y: number) => {
    const kb = keyboardHeight > 0 ? keyboardHeight : 300;
    const offset = Math.max(0, y - kb + 110);
    setTimeout(() => {
      scrollRef.current?.scrollTo?.({ y: offset, animated: true });
    }, 60);
  };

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
            styles.topBar,
            {
              borderBottomColor: tokens.cardBorder,
              borderBottomWidth: tokens.hairlineWidth,
            },
          ]}
        >
          <Text style={[styles.topTitle, { color: tokens.textPrimary }]}>
            {mode === 'add'
              ? t('Add New Product', 'नया प्रोडक्ट जोड़ें')
              : t('Edit Product', 'प्रोडक्ट बदलें')}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}
          >
            <X size={18} color={tokens.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.content,
            {
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 120 : 60,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Single Compulsory Product Photo */}
          <ProductImagePairPicker
            tokens={tokens}
            imageUri={draft.frontImageUri}
            onChangeImage={(uri) =>
              setDraft((p) => ({ ...p, frontImageUri: uri, backImageUri: uri }))
            }
          />

          {/* Basic Info & Category */}
          <DashboardCard tokens={tokens} style={styles.sectionCard}>
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Basic Information', 'मूल जानकारी')}
            </Text>

            <TextInput
              value={draft.name}
              onChangeText={(v) => setDraft((p) => ({ ...p, name: v }))}
              placeholder={t(
                'Product Name * (Required)',
                'प्रोडक्ट का नाम * (अनिवार्य)'
              )}
              placeholderTextColor={tokens.textMuted}
              style={[
                styles.input,
                { backgroundColor: tokens.subtleBg, color: tokens.textPrimary },
              ]}
            />

            <View style={styles.row2}>
              <TextInput
                value={draft.brand}
                onChangeText={(v) => setDraft((p) => ({ ...p, brand: v }))}
                placeholder={t('Brand / Company', 'कंपनी / ब्रांड')}
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.input,
                  styles.half,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                  },
                ]}
              />
              <TextInput
                value={draft.unit}
                onChangeText={(v) => setDraft((p) => ({ ...p, unit: v }))}
                placeholder={t('Unit * (pcs, box, m)', 'यूनिट * (pcs, box, m)')}
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.input,
                  styles.half,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                  },
                ]}
              />
            </View>

            <View style={styles.row2}>
              <TextInput
                value={draft.modelOrVariant}
                onChangeText={(v) =>
                  setDraft((p) => ({ ...p, modelOrVariant: v }))
                }
                placeholder={t('Model / Variant', 'मॉडल / वेरिएंट')}
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.input,
                  styles.half,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                  },
                ]}
              />
              <TextInput
                value={draft.quality}
                onChangeText={(v) => setDraft((p) => ({ ...p, quality: v }))}
                placeholder={t('Quality', 'क्वालिटी')}
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.input,
                  styles.half,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                  },
                ]}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: tokens.textSecondary }]}>
              {t('Category *', 'श्रेणी *')}
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {categories.map((cat) => {
                const active = draft.category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setDraft((p) => ({ ...p, category: cat }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? tokens.accent
                          : tokens.subtleBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#FFFFFF' : tokens.textSecondary },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {draft.category === 'Custom' && (
              <TextInput
                value={draft.customCategory}
                onChangeText={(v) =>
                  setDraft((p) => ({ ...p, customCategory: v }))
                }
                onFocus={() => liftTo(340)}
                placeholder={t(
                  'Enter Custom Category Name *',
                  'नई श्रेणी का नाम लिखें *'
                )}
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                  },
                ]}
              />
            )}

            <TextInput
              value={draft.description}
              onChangeText={(v) => setDraft((p) => ({ ...p, description: v }))}
              onFocus={() => liftTo(400)}
              placeholder={t('Description (optional)', 'विवरण (वैकल्पिक)')}
              placeholderTextColor={tokens.textMuted}
              multiline
              style={[
                styles.textArea,
                { backgroundColor: tokens.subtleBg, color: tokens.textPrimary },
              ]}
            />
          </DashboardCard>

          {/* Price & Margin */}
          <DashboardCard tokens={tokens} style={styles.sectionCard}>
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Pricing (₹)', 'कीमत (₹)')}
            </Text>

            <View style={styles.row2}>
              <View style={styles.half}>
                <Text
                  style={[styles.fieldLabel, { color: tokens.textSecondary }]}
                >
                  {t('Cost Price (₹)', 'खरीद रेट (₹)')}
                </Text>
                <TextInput
                  value={draft.costPriceRupees}
                  onChangeText={(v) =>
                    setDraft((p) => ({
                      ...p,
                      costPriceRupees: v.replace(/[^0-9.]/g, ''),
                    }))
                  }
                  onFocus={() => liftTo(480)}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={tokens.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: tokens.subtleBg,
                      color: tokens.textPrimary,
                    },
                  ]}
                />
              </View>

              <View style={styles.half}>
                <Text
                  style={[styles.fieldLabel, { color: tokens.textSecondary }]}
                >
                  {t('Selling Price (₹)', 'बिक्री रेट (₹)')}
                </Text>
                <TextInput
                  value={draft.sellPriceRupees}
                  onChangeText={(v) =>
                    setDraft((p) => ({
                      ...p,
                      sellPriceRupees: v.replace(/[^0-9.]/g, ''),
                    }))
                  }
                  onFocus={() => liftTo(480)}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={tokens.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: tokens.subtleBg,
                      color: tokens.textPrimary,
                    },
                  ]}
                />
              </View>
            </View>

            <Text
              style={[
                styles.marginNote,
                { color: marginRupees >= 0 ? '#059669' : '#DC2626' },
              ]}
            >
              {t('Unit Margin', 'प्रति यूनिट मार्जिन')}: ₹
              {Math.round(marginRupees).toLocaleString('en-IN')}
            </Text>
          </DashboardCard>

          {/* Stock & Warranty */}
          <DashboardCard tokens={tokens} style={styles.sectionCard}>
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Stock & Warranty', 'स्टॉक व वारंटी')}
            </Text>

            <View style={styles.row2}>
              {mode === 'add' && (
                <View style={styles.half}>
                  <Text
                    style={[styles.fieldLabel, { color: tokens.textSecondary }]}
                  >
                    {t('Opening Stock', 'शुरुआती स्टॉक')}
                  </Text>
                  <TextInput
                    value={draft.openingStock}
                    onChangeText={(v) =>
                      setDraft((p) => ({
                        ...p,
                        openingStock: v.replace(/[^0-9]/g, ''),
                      }))
                    }
                    onFocus={() => liftTo(600)}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={tokens.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: tokens.subtleBg,
                        color: tokens.textPrimary,
                      },
                    ]}
                  />
                </View>
              )}

              <View style={styles.half}>
                <Text
                  style={[styles.fieldLabel, { color: tokens.textSecondary }]}
                >
                  {t('Low Stock Alert At', 'कम स्टॉक सीमा')}
                </Text>
                <TextInput
                  value={draft.lowStockThreshold}
                  onChangeText={(v) =>
                    setDraft((p) => ({
                      ...p,
                      lowStockThreshold: v.replace(/[^0-9]/g, ''),
                    }))
                  }
                  onFocus={() => liftTo(600)}
                  keyboardType="numeric"
                  placeholder="5"
                  placeholderTextColor={tokens.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: tokens.subtleBg,
                      color: tokens.textPrimary,
                    },
                  ]}
                />
              </View>

              <View style={styles.half}>
                <Text
                  style={[styles.fieldLabel, { color: tokens.textSecondary }]}
                >
                  {t('Warranty (Months)', 'वारंटी (माह)')}
                </Text>
                <TextInput
                  value={draft.warrantyMonths}
                  onChangeText={(v) =>
                    setDraft((p) => ({
                      ...p,
                      warrantyMonths: v.replace(/[^0-9]/g, ''),
                    }))
                  }
                  onFocus={() => liftTo(600)}
                  keyboardType="numeric"
                  placeholder="12"
                  placeholderTextColor={tokens.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: tokens.subtleBg,
                      color: tokens.textPrimary,
                    },
                  ]}
                />
              </View>
            </View>
          </DashboardCard>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={isSubmitting}
            onPress={() => onSubmit(draft)}
            style={[
              styles.saveBtn,
              { backgroundColor: tokens.accent },
              isSubmitting && { opacity: 0.6 },
            ]}
          >
            <Check size={18} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>
              {isSubmitting
                ? t('Saving Product...', 'सेव हो रहा है...')
                : mode === 'add'
                  ? t('Save Product', 'प्रोडक्ट सेव करें')
                  : t('Update Product', 'प्रोडक्ट अपडेट करें')}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 18,
    gap: 14,
  },
  sectionCard: {
    padding: 14,
    gap: 10,
  },
  secTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  textArea: {
    minHeight: 72,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  half: {
    flex: 1,
    minWidth: '46%',
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  marginNote: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  saveBtn: {
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});