import React, { useState } from 'react';
import {
  Alert,
  Modal,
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
import { ADJUSTMENT_REASONS, type AdjustmentReasonKey } from './types';
import type { MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  visible: boolean;
  tokens: MobileThemeTokens;
  product: any | null;
  onClose: () => void;
  onApplyStockChange: (params: {
    productId: string;
    mode: 'add' | 'adjust';
    direction: 'in' | 'out';
    qty: number;
    rateRupees: number;
    reason: AdjustmentReasonKey;
    note: string;
  }) => Promise<void> | void;
}

export const StockAdjustmentModalView: React.FC<Props> = ({
  visible,
  tokens,
  product,
  onClose,
  onApplyStockChange,
}) => {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'add' | 'adjust'>('add');
  const [direction, setDirection] = useState<'in' | 'out'>('in');
  const [qtyText, setQtyText] = useState('');
  const [rateText, setRateText] = useState(
    product ? String(Math.round(Number(product.costPricePaise || 0) / 100)) : '0'
  );
  const [reason, setReason] = useState<AdjustmentReasonKey>('Stock Correction');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  if (!product) return null;

  const currentStock = Number(product.currentStock || 0);
  const parsedQty = Math.max(0, parseInt(qtyText || '0', 10) || 0);
  const isAdding = mode === 'add' || direction === 'in';
  const projectedStock = isAdding
    ? currentStock + parsedQty
    : Math.max(0, currentStock - parsedQty);

  const handleSave = async () => {
    if (saving) return;
    if (parsedQty <= 0) {
      Alert.alert(
        t('Invalid Quantity', 'अमान्य मात्रा'),
        t('Enter quantity greater than 0.', '0 से अधिक मात्रा दर्ज करें।')
      );
      return;
    }

    if (!isAdding && parsedQty > currentStock) {
      Alert.alert(
        t('Insufficient Stock', 'स्टॉक कम है'),
        t(
          `Cannot deduct ${parsedQty} when only ${currentStock} is in stock.`,
          `उपलब्ध ${currentStock} स्टॉक से अधिक (${parsedQty}) नहीं घटाया जा सकता।`
        )
      );
      return;
    }

    setSaving(true);
    try {
      await onApplyStockChange({
        productId: product.id,
        mode,
        direction: isAdding ? 'in' : 'out',
        qty: parsedQty,
        rateRupees: parseFloat(rateText || '0') || 0,
        reason: mode === 'add' ? 'Opening Stock' : reason,
        note: note.trim(),
      });
      setQtyText('');
      setNote('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: tokens.canvasBg }]}>
        <View style={[styles.header, { borderBottomColor: tokens.cardBorder, borderBottomWidth: tokens.hairlineWidth }]}>
          <Text numberOfLines={1} style={[styles.title, { color: tokens.textPrimary, flex: 1 }]}>
            {product.name}
          </Text>
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}>
            <X size={18} color={tokens.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <DashboardCard tokens={tokens} style={styles.card}>
            <Text style={[styles.subInfo, { color: tokens.textSecondary }]}>
              {t('Current Stock', 'मौजूदा स्टॉक')}:{' '}
              <Text style={{ color: tokens.textPrimary, fontWeight: '800' }}>
                {currentStock} {product.unit || 'pcs'}
              </Text>
            </Text>

            <View style={styles.row2}>
              <TouchableOpacity
                onPress={() => {
                  setMode('add');
                  setDirection('in');
                }}
                style={[styles.modeBtn, { backgroundColor: mode === 'add' ? tokens.accent : tokens.subtleBg }]}
              >
                <Text style={[styles.modeText, { color: mode === 'add' ? '#FFFFFF' : tokens.textSecondary }]}>
                  {t('Add Stock', 'स्टॉक जोड़ें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setMode('adjust')}
                style={[styles.modeBtn, { backgroundColor: mode === 'adjust' ? tokens.accent : tokens.subtleBg }]}
              >
                <Text style={[styles.modeText, { color: mode === 'adjust' ? '#FFFFFF' : tokens.textSecondary }]}>
                  {t('Adjust Stock', 'स्टॉक समायोजन')}
                </Text>
              </TouchableOpacity>
            </View>

            {mode === 'adjust' && (
              <View style={styles.row2}>
                <TouchableOpacity
                  onPress={() => setDirection('in')}
                  style={[styles.modeBtn, { backgroundColor: direction === 'in' ? '#059669' : tokens.subtleBg }]}
                >
                  <Text style={[styles.modeText, { color: direction === 'in' ? '#FFFFFF' : tokens.textSecondary }]}>
                    + {t('Increase', 'बढ़ाएं')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setDirection('out')}
                  style={[styles.modeBtn, { backgroundColor: direction === 'out' ? '#DC2626' : tokens.subtleBg }]}
                >
                  <Text style={[styles.modeText, { color: direction === 'out' ? '#FFFFFF' : tokens.textSecondary }]}>
                    - {t('Decrease', 'घटाएं')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={[styles.label, { color: tokens.textSecondary }]}>
              {t('Quantity', 'मात्रा')} *
            </Text>
            <TextInput
              value={qtyText}
              onChangeText={(v) => setQtyText(v.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={tokens.textMuted}
              style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}
            />

            {mode === 'add' && (
              <>
                <Text style={[styles.label, { color: tokens.textSecondary }]}>
                  {t('Purchase Rate (₹)', 'खरीद रेट (₹)')}
                </Text>
                <TextInput
                  value={rateText}
                  onChangeText={(v) => setRateText(v.replace(/[^0-9.]/g, ''))}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={tokens.textMuted}
                  style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}
                />
              </>
            )}

            {mode === 'adjust' && (
              <>
                <Text style={[styles.label, { color: tokens.textSecondary }]}>
                  {t('Reason *', 'कारण *')}
                </Text>
                <View style={styles.reasonsWrap}>
                  {ADJUSTMENT_REASONS.map((r) => {
                    const active = reason === r;
                    return (
                      <TouchableOpacity
                        key={r}
                        onPress={() => setReason(r)}
                        style={[styles.reasonChip, { backgroundColor: active ? tokens.accent : tokens.subtleBg }]}
                      >
                        <Text style={[styles.reasonText, { color: active ? '#FFFFFF' : tokens.textSecondary }]}>
                          {r}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <Text style={[styles.label, { color: tokens.textSecondary }]}>
              {t('Note (optional)', 'नोट (वैकल्पिक)')}
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t('Add remark...', 'नोट लिखें...')}
              placeholderTextColor={tokens.textMuted}
              style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}
            />

            <View style={[styles.previewBox, { backgroundColor: tokens.subtleBg }]}>
              <Text style={[styles.previewLabel, { color: tokens.textSecondary }]}>
                {t('Resulting Stock', 'नया स्टॉक')}:
              </Text>
              <Text style={[styles.previewVal, { color: tokens.accent }]}>
                {projectedStock} {product.unit || 'pcs'}
              </Text>
            </View>
          </DashboardCard>

          <TouchableOpacity
            disabled={saving}
            onPress={handleSave}
            style={[styles.saveBtn, { backgroundColor: tokens.accent }, saving && { opacity: 0.6 }]}
          >
            <Check size={18} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>
              {saving ? t('Saving...', 'सेव हो रहा है...') : t('Confirm Stock Update', 'स्टॉक अपडेट सेव करें')}
            </Text>
          </TouchableOpacity>
        </ScrollView>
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
  subInfo: { fontSize: 13 },
  row2: { flexDirection: 'row', gap: 8 },
  modeBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: { fontSize: 12.5, fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '600' },
  input: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  reasonsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reasonChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  reasonText: { fontSize: 11.5, fontWeight: '700' },
  previewBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  previewLabel: { fontSize: 12.5, fontWeight: '600' },
  previewVal: { fontSize: 16, fontWeight: '800' },
  saveBtn: {
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});