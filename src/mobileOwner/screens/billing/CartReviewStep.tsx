import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  Banknote,
  Check,
  Edit3,
  Minus,
  Plus,
  ReceiptText,
  Shield,
  Smartphone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react-native';
import type { PaymentMode } from '../../../context/InventoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import type { MobileCartItem } from './types';

interface Props {
  tokens: MobileThemeTokens;
  cart: MobileCartItem[];
  isWalkInCustomer: boolean;
  customerName: string;
  customerPhone: string;
  paymentMode: PaymentMode;
  warrantyMonths: number;
  enableGst: boolean;
  gstRatePercent: number;
  gstType: 'inclusive' | 'exclusive';
  customGrandTotalPaise: number | null;
  paidRupeesText: string;
  isSaving: boolean;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onToggleWalkIn: () => void;
  onChangeCustomerName: (v: string) => void;
  onChangeCustomerPhone: (v: string) => void;
  onChangePaymentMode: (m: PaymentMode) => void;
  onChangeWarrantyMonths: (months: number) => void;
  onChangeCustomGrandTotalPaise: (paise: number | null) => void;
  onChangePaidRupeesText: (v: string) => void;
  onBackToCatalog: () => void;
  onGenerateBill: () => void;
}

const WARRANTY_OPTIONS = [0, 3, 6, 12, 24, 36];

export const CartReviewStep: React.FC<Props> = ({
  tokens,
  cart,
  isWalkInCustomer,
  customerName,
  customerPhone,
  paymentMode,
  warrantyMonths,
  enableGst,
  gstRatePercent,
  gstType,
  customGrandTotalPaise,
  paidRupeesText,
  isSaving,
  onUpdateQty,
  onRemoveItem,
  onToggleWalkIn,
  onChangeCustomerName,
  onChangeCustomerPhone,
  onChangePaymentMode,
  onChangeWarrantyMonths,
  onChangeCustomGrandTotalPaise,
  onChangePaidRupeesText,
  onBackToCatalog,
  onGenerateBill,
}) => {
  const { t } = useLanguage();
  const [editTotalModal, setEditTotalModal] = useState(false);
  const [totalDraftRupees, setTotalDraftRupees] = useState('');
  const [isPartialPayment, setIsPartialPayment] = useState(false);

  const subtotalPaise = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty * item.sellPricePaise, 0),
    [cart]
  );

  const gstPaise = useMemo(() => {
    if (!enableGst || gstRatePercent <= 0) return 0;
    if (gstType === 'inclusive') {
      return Math.round(
        subtotalPaise - subtotalPaise / (1 + gstRatePercent / 100)
      );
    }
    return Math.round((subtotalPaise * gstRatePercent) / 100);
  }, [enableGst, gstRatePercent, gstType, subtotalPaise]);

  const computedTotalPaise = useMemo(() => {
    if (enableGst && gstRatePercent > 0 && gstType !== 'inclusive') {
      return subtotalPaise + gstPaise;
    }
    return subtotalPaise;
  }, [enableGst, gstRatePercent, gstType, subtotalPaise, gstPaise]);

  const grandTotalPaise =
    customGrandTotalPaise !== null ? customGrandTotalPaise : computedTotalPaise;

  useEffect(() => {
    if (!isPartialPayment) {
      onChangePaidRupeesText(String(Math.round(grandTotalPaise / 100)));
    }
  }, [isPartialPayment, grandTotalPaise, onChangePaidRupeesText]);

  const paidPaise = useMemo(() => {
    if (!isPartialPayment) return grandTotalPaise;
    const num = parseFloat(paidRupeesText || '0');
    if (Number.isNaN(num) || num <= 0) return 0;
    return Math.min(grandTotalPaise, Math.round(num * 100));
  }, [isPartialPayment, paidRupeesText, grandTotalPaise]);

  const duePaise = Math.max(0, grandTotalPaise - paidPaise);

  const openEditGrandTotal = () => {
    setTotalDraftRupees(String(Math.round(grandTotalPaise / 100)));
    setEditTotalModal(true);
  };

  const applyCustomGrandTotal = () => {
    const parsed = parseFloat(totalDraftRupees);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onChangeCustomGrandTotalPaise(Math.round(parsed * 100));
    }
    setEditTotalModal(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onBackToCatalog}
          style={[
            styles.backBtn,
            {
              backgroundColor: tokens.cardBg,
              borderColor: tokens.cardBorder,
              borderWidth: tokens.hairlineWidth,
            },
          ]}
        >
          <ArrowLeft size={17} color={tokens.textPrimary} />
          <Text style={[styles.backText, { color: tokens.textPrimary }]}>
            {t('Items', 'सामान')}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.heading, { color: tokens.textPrimary }]}>
          {t('Review & Checkout', 'बिल समीक्षा व भुगतान')}
        </Text>

        <View style={{ width: 68 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <DashboardCard tokens={tokens} style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
            {t('Selected Items', 'चयनित सामान')} ({cart.length})
          </Text>

          {cart.length === 0 ? (
            <View style={styles.emptyCart}>
              <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
                {t('No items in cart.', 'कार्ट में कोई सामान नहीं है।')}
              </Text>
              <TouchableOpacity
                onPress={onBackToCatalog}
                style={[styles.browseBtn, { backgroundColor: tokens.accent }]}
              >
                <Text style={styles.browseBtnText}>
                  {t('Browse Products', 'सामान चुनें')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            cart.map((item) => {
              const lineTotal = item.qty * item.sellPricePaise;
              return (
                <View
                  key={item.productId}
                  style={[
                    styles.cartRow,
                    {
                      borderBottomColor: tokens.cardBorder,
                      borderBottomWidth: tokens.hairlineWidth,
                    },
                  ]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.itemName, { color: tokens.textPrimary }]}
                    >
                      {item.name}
                    </Text>
                    <Text style={[styles.itemRate, { color: tokens.textMuted }]}>
                      {formatRupees(item.sellPricePaise, true)} / {item.unit}
                    </Text>
                  </View>

                  <View style={styles.qtyControl}>
                    <TouchableOpacity
                      onPress={() => onUpdateQty(item.productId, -1)}
                      style={[
                        styles.qBtn,
                        { backgroundColor: tokens.subtleBg },
                      ]}
                    >
                      <Minus size={14} color={tokens.textPrimary} />
                    </TouchableOpacity>
                    <Text style={[styles.qVal, { color: tokens.textPrimary }]}>
                      {item.qty}
                    </Text>
                    <TouchableOpacity
                      onPress={() => onUpdateQty(item.productId, 1)}
                      style={[
                        styles.qBtn,
                        { backgroundColor: tokens.subtleBg },
                      ]}
                    >
                      <Plus size={14} color={tokens.textPrimary} />
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.lineTotal, { color: tokens.textPrimary }]}>
                    {formatRupees(lineTotal, true)}
                  </Text>

                  <TouchableOpacity
                    onPress={() => onRemoveItem(item.productId)}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  >
                    <Trash2 size={16} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </DashboardCard>

        <DashboardCard tokens={tokens} style={styles.sectionCard}>
          <View style={styles.custHeader}>
            <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
              {t('Customer Details', 'ग्राहक विवरण')}
            </Text>

            <TouchableOpacity
              onPress={onToggleWalkIn}
              style={[
                styles.walkInBtn,
                {
                  backgroundColor: isWalkInCustomer
                    ? tokens.accent
                    : tokens.subtleBg,
                },
              ]}
            >
              <UserCheck
                size={14}
                color={isWalkInCustomer ? '#FFFFFF' : tokens.textSecondary}
              />
              <Text
                style={[
                  styles.walkInText,
                  {
                    color: isWalkInCustomer
                      ? '#FFFFFF'
                      : tokens.textSecondary,
                  },
                ]}
              >
                {t('Walk-in Customer', 'दुकान ग्राहक')}
              </Text>
            </TouchableOpacity>
          </View>

          {isWalkInCustomer ? (
            <Text style={[styles.walkInNote, { color: tokens.textMuted }]}>
              {t(
                'Walk-in Customer active: Billing without customer name or phone.',
                'दुकान ग्राहक सक्रिय: बिना नाम या फोन के बिल बनेगा।'
              )}
            </Text>
          ) : (
            <View style={styles.inputsStack}>
              <TextInput
                value={customerName}
                onChangeText={onChangeCustomerName}
                placeholder={t(
                  'Customer Name * (Required)',
                  'ग्राहक का नाम * (अनिवार्य)'
                )}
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

              <TextInput
                value={customerPhone}
                onChangeText={(txt) =>
                  onChangeCustomerPhone(txt.replace(/[^0-9]/g, ''))
                }
                placeholder={t(
                  'Mobile Number (Optional)',
                  'मोबाइल नंबर (वैकल्पिक)'
                )}
                placeholderTextColor={tokens.textMuted}
                keyboardType="phone-pad"
                maxLength={10}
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
          )}
        </DashboardCard>

        <DashboardCard tokens={tokens} style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
            {t('Payment Mode', 'भुगतान माध्यम')}
          </Text>

          <View style={styles.modeRow}>
            {(['UPI', 'Cash'] as PaymentMode[]).map((mode) => {
              const active = paymentMode === mode;
              const IconComp = mode === 'UPI' ? Smartphone : Banknote;
              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => onChangePaymentMode(mode)}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: active ? tokens.accent : tokens.subtleBg,
                      borderColor: active ? tokens.accent : tokens.cardBorder,
                      borderWidth: tokens.hairlineWidth,
                    },
                  ]}
                >
                  <IconComp
                    size={17}
                    color={active ? '#FFFFFF' : tokens.textSecondary}
                  />
                  <Text
                    style={[
                      styles.modeText,
                      { color: active ? '#FFFFFF' : tokens.textPrimary },
                    ]}
                  >
                    {mode}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.partialToggleRow}>
            <TouchableOpacity
              onPress={() => setIsPartialPayment(false)}
              style={[
                styles.payTypeBtn,
                {
                  backgroundColor: !isPartialPayment
                    ? tokens.accent
                    : tokens.subtleBg,
                  borderColor: !isPartialPayment
                    ? tokens.accent
                    : tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            >
              <Text
                style={[
                  styles.payTypeText,
                  { color: !isPartialPayment ? '#FFFFFF' : tokens.textPrimary },
                ]}
              >
                {t('Full Payment', 'पूरा भुगतान')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setIsPartialPayment(true);
                if (!paidRupeesText) {
                  onChangePaidRupeesText('0');
                }
              }}
              style={[
                styles.payTypeBtn,
                {
                  backgroundColor: isPartialPayment
                    ? tokens.accent
                    : tokens.subtleBg,
                  borderColor: isPartialPayment
                    ? tokens.accent
                    : tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            >
              <Text
                style={[
                  styles.payTypeText,
                  { color: isPartialPayment ? '#FFFFFF' : tokens.textPrimary },
                ]}
              >
                {t('Partial Payment', 'आंशिक भुगतान')}
              </Text>
            </TouchableOpacity>
          </View>

          {isPartialPayment && (
            <View style={styles.partialBox}>
              <Text style={[styles.partialLabel, { color: tokens.textSecondary }]}>
                {t('Paid Now (₹)', 'अभी दिया गया भुगतान (₹)')}
              </Text>
              <TextInput
                value={paidRupeesText}
                onChangeText={(txt) =>
                  onChangePaidRupeesText(txt.replace(/[^0-9.]/g, ''))
                }
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={tokens.textMuted}
                style={[
                  styles.paidBox,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              />
              <View style={styles.dueRow}>
                <Text style={[styles.dueKey, { color: tokens.textSecondary }]}>
                  {t('Due / Balance', 'बकाया राशि')}
                </Text>
                <Text
                  style={[
                    styles.dueVal,
                    { color: duePaise > 0 ? '#DC2626' : '#059669' },
                  ]}
                >
                  {formatRupees(duePaise, true)}
                </Text>
              </View>
            </View>
          )}
        </DashboardCard>

        <DashboardCard tokens={tokens} style={styles.sectionCard}>
          <View style={styles.custHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Shield size={16} color={tokens.accent} />
              <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
                {t('Warranty Period', 'वारंटी अवधि')}
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.wRow}
          >
            {WARRANTY_OPTIONS.map((m) => {
              const active = warrantyMonths === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => onChangeWarrantyMonths(m)}
                  style={[
                    styles.wChip,
                    {
                      backgroundColor: active ? tokens.accent : tokens.subtleBg,
                      borderColor: active ? tokens.accent : tokens.cardBorder,
                      borderWidth: tokens.hairlineWidth,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.wText,
                      { color: active ? '#FFFFFF' : tokens.textSecondary },
                    ]}
                  >
                    {m === 0
                      ? t('No Warranty', 'कोई वारंटी नहीं')
                      : `${m} ${t('Months', 'महीने')}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </DashboardCard>

        <DashboardCard tokens={tokens} style={styles.sectionCard}>
          <View style={styles.sumRow}>
            <Text style={[styles.sumLabel, { color: tokens.textSecondary }]}>
              {t('Subtotal', 'उप-योग')}
            </Text>
            <Text style={[styles.sumVal, { color: tokens.textPrimary }]}>
              {formatRupees(subtotalPaise, true)}
            </Text>
          </View>

          {enableGst && gstRatePercent > 0 && (
            <View style={styles.sumRow}>
              <Text style={[styles.sumLabel, { color: tokens.textSecondary }]}>
                GST ({gstRatePercent}% {gstType})
              </Text>
              <Text style={[styles.sumVal, { color: tokens.textPrimary }]}>
                {formatRupees(gstPaise, true)}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.divider,
              { backgroundColor: tokens.cardBorder },
            ]}
          />

          <View style={styles.sumRow}>
            <Text style={[styles.grandLabel, { color: tokens.textPrimary }]}>
              {t('Grand Total', 'कुल योग')}
            </Text>
            <View style={styles.grandRight}>
              <Text style={[styles.grandVal, { color: tokens.accent }]}>
                {formatRupees(grandTotalPaise, true)}
              </Text>
              <TouchableOpacity
                onPress={openEditGrandTotal}
                style={[
                  styles.editTotalBtn,
                  { backgroundColor: tokens.subtleBg },
                ]}
              >
                <Edit3 size={13} color={tokens.textPrimary} />
                <Text
                  style={[styles.editTotalText, { color: tokens.textPrimary }]}
                >
                  {t('Edit', 'बदलें')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </DashboardCard>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={cart.length === 0 || isSaving}
          onPress={onGenerateBill}
          style={[
            styles.generateBtn,
            { backgroundColor: tokens.accent },
            (cart.length === 0 || isSaving) && { opacity: 0.5 },
          ]}
        >
          <ReceiptText size={19} color="#FFFFFF" />
          <Text style={styles.generateText}>
            {isSaving
              ? t('Generating Bill...', 'बिल बन रहा है...')
              : t('Generate Invoice', 'बिल बनाएं')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={editTotalModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEditTotalModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <DashboardCard tokens={tokens} style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: tokens.textPrimary }]}>
                {t('Edit Grand Total (₹)', 'कुल राशि बदलें (₹)')}
              </Text>
              <TouchableOpacity onPress={() => setEditTotalModal(false)}>
                <X size={18} color={tokens.textMuted} />
              </TouchableOpacity>
            </View>

            <TextInput
              value={totalDraftRupees}
              onChangeText={(txt) =>
                setTotalDraftRupees(txt.replace(/[^0-9.]/g, ''))
              }
              keyboardType="numeric"
              autoFocus
              style={[
                styles.modalInput,
                {
                  backgroundColor: tokens.subtleBg,
                  color: tokens.textPrimary,
                },
              ]}
            />

            <View style={styles.modalActions}>
              {customGrandTotalPaise !== null && (
                <TouchableOpacity
                  onPress={() => {
                    onChangeCustomGrandTotalPaise(null);
                    setEditTotalModal(false);
                  }}
                  style={[
                    styles.modalBtn,
                    { backgroundColor: tokens.subtleBg },
                  ]}
                >
                  <Text
                    style={{
                      color: tokens.textSecondary,
                      fontWeight: '700',
                      fontSize: 12.5,
                    }}
                  >
                    {t('Reset', 'रीसेट')}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={applyCustomGrandTotal}
                style={[styles.modalBtn, { backgroundColor: tokens.accent }]}
              >
                <Check size={15} color="#FFFFFF" />
                <Text
                  style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}
                >
                  {t('Apply', 'लागू करें')}
                </Text>
              </TouchableOpacity>
            </View>
          </DashboardCard>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
  },
  backText: { fontSize: 12.5, fontWeight: '700' },
  heading: { fontSize: 16.5, fontWeight: '800' },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 130,
    gap: 14,
  },
  sectionCard: { padding: 14, gap: 10 },
  sectionTitle: { fontSize: 14.5, fontWeight: '800' },
  emptyCart: { alignItems: 'center', paddingVertical: 16, gap: 10 },
  emptyText: { fontSize: 13 },
  browseBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  browseBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  itemName: { fontSize: 13.5, fontWeight: '700' },
  itemRate: { fontSize: 11.5 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qVal: { fontSize: 13, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  lineTotal: {
    fontSize: 13.5,
    fontWeight: '800',
    minWidth: 62,
    textAlign: 'right',
  },
  custHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  walkInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  walkInText: { fontSize: 11.5, fontWeight: '700' },
  walkInNote: { fontSize: 12, lineHeight: 17 },
  inputsStack: { gap: 10 },
  input: { height: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 13.5 },
  modeRow: { flexDirection: 'row', gap: 10 },
  modeBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  modeText: { fontSize: 13.5, fontWeight: '700' },
  partialToggleRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  payTypeBtn: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payTypeText: { fontSize: 12, fontWeight: '700' },
  partialBox: { gap: 8, marginTop: 2 },
  partialLabel: { fontSize: 12, fontWeight: '700' },
  paidBox: {
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '700',
  },
  dueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  dueKey: { fontSize: 12.5, fontWeight: '700' },
  dueVal: { fontSize: 14, fontWeight: '800' },
  wRow: { gap: 8, paddingRight: 6 },
  wChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wText: { fontSize: 11.5, fontWeight: '700' },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sumLabel: { fontSize: 13 },
  sumVal: { fontSize: 13.5, fontWeight: '700' },
  divider: { height: 1, marginVertical: 2 },
  grandLabel: { fontSize: 15, fontWeight: '800' },
  grandRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grandVal: { fontSize: 17, fontWeight: '800' },
  editTotalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  editTotalText: { fontSize: 11.5, fontWeight: '700' },
  generateBtn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  generateText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: { padding: 16, gap: 12 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 15.5, fontWeight: '800' },
  modalInput: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '700',
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  modalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
  },
});