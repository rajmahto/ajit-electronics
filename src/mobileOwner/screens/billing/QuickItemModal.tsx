import React, { useState } from 'react';
import {
  Alert,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Sparkles, X } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import type { MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  visible: boolean;
  tokens: MobileThemeTokens;
  onClose: () => void;
  onAddQuickItem: (payload: {
    name: string;
    sellRateRupees: number;
    qty: number;
    unit: string;
  }) => void;
}

export const QuickItemModal: React.FC<Props> = ({
  visible,
  tokens,
  onClose,
  onAddQuickItem,
}) => {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [rateText, setRateText] = useState('');
  const [qtyText, setQtyText] = useState('1');
  const [unit, setUnit] = useState('pcs');

  const handleSave = () => {
    const cleanName = name.trim();
    const rate = parseFloat(rateText);
    const qty = Math.max(1, parseInt(qtyText || '1', 10) || 1);

    if (!cleanName) {
      Alert.alert(
        t('Item Name Required', 'सामान का नाम आवश्यक है'),
        t('Enter the name of the unlisted item.', 'बिना सूचीबद्ध सामान का नाम लिखें।')
      );
      return;
    }

    if (Number.isNaN(rate) || rate <= 0) {
      Alert.alert(
        t('Valid Rate Required', 'सही रेट आवश्यक है'),
        t('Enter a selling rate greater than ₹0.', '₹0 से अधिक बिक्री रेट लिखें।')
      );
      return;
    }

    onAddQuickItem({
      name: cleanName,
      sellRateRupees: rate,
      qty,
      unit: unit.trim() || 'pcs',
    });

    setName('');
    setRateText('');
    setQtyText('1');
    setUnit('pcs');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.backdrop}>
        <DashboardCard tokens={tokens} style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Sparkles size={17} color={tokens.accent} />
              <Text style={[styles.title, { color: tokens.textPrimary }]}>
                {t('Quick Unlisted Item', 'क्विक नया सामान (अनलिस्टेड)')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}
            >
              <X size={16} color={tokens.textPrimary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.hint, { color: tokens.textMuted }]}>
            {t(
              'Adds to bill now and saves to Inventory so you can fill photo & full details later.',
              'अभी बिल में जुड़ेगा और इन्वेंटरी में सेव होगा ताकि बाद में फोटो व पूरी जानकारी भर सकें।'
            )}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: tokens.textSecondary }]}>
              {t('Item Name *', 'सामान का नाम *')}
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t(
                'e.g. 2.5 sqmm Copper Wire Cut',
                'जैसे: 2.5 sqmm कॉपर वायर कट'
              )}
              placeholderTextColor={tokens.textMuted}
              autoFocus
              style={[
                styles.input,
                {
                  backgroundColor: tokens.subtleBg,
                  color: tokens.textPrimary,
                  borderColor: tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            />
          </View>

          <View style={styles.row2}>
            <View style={styles.half}>
              <Text style={[styles.label, { color: tokens.textSecondary }]}>
                {t('Sell Rate (₹) *', 'बिक्री रेट (₹) *')}
              </Text>
              <TextInput
                value={rateText}
                onChangeText={(txt) => setRateText(txt.replace(/[^0-9.]/g, ''))}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              />
            </View>

            <View style={styles.half}>
              <Text style={[styles.label, { color: tokens.textSecondary }]}>
                {t('Qty *', 'मात्रा *')}
              </Text>
              <TextInput
                value={qtyText}
                onChangeText={(txt) => setQtyText(txt.replace(/[^0-9]/g, ''))}
                keyboardType="numeric"
                placeholder="1"
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: tokens.textSecondary }]}>
              {t('Unit', 'यूनिट')}
            </Text>
            <TextInput
              value={unit}
              onChangeText={setUnit}
              placeholder="pcs / meter / box"
              placeholderTextColor={tokens.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: tokens.subtleBg,
                  color: tokens.textPrimary,
                  borderColor: tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            />
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: tokens.subtleBg,
                  borderColor: tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            >
              <Text style={[styles.cancelText, { color: tokens.textPrimary }]}>
                {t('Cancel', 'रद्द करें')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              style={[styles.addBtn, { backgroundColor: tokens.accent }]}
            >
              <Check size={16} color="#FFFFFF" />
              <Text style={styles.addText}>
                {t('Add to Bill', 'बिल में जोड़ें')}
              </Text>
            </TouchableOpacity>
          </View>
        </DashboardCard>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  card: {
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
    gap: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  addBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});