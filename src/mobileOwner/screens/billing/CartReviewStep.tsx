import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Platform,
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
  Edit3,
  FileCheck2,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
} from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import { DashboardCard } from '../../components/common/DashboardCard';
import type { MobileCartItem } from './types';
import type { PaymentMode } from '../../../context/InventoryContext';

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
  isSaving: boolean;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onToggleWalkIn: () => void;
  onChangeCustomerName: (v: string) => void;
  onChangeCustomerPhone: (v: string) => void;
  onChangePaymentMode: (v: PaymentMode) => void;
  onChangeWarrantyMonths: (v: number) => void;
  onChangeCustomGrandTotalPaise: (nextPaise: number | null) => void;
  onBackToCatalog: () => void;
  onGenerateBill: () => void;
}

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
  isSaving,
  onUpdateQty,
  onRemoveItem,
  onToggleWalkIn,
  onChangeCustomerName,
  onChangeCustomerPhone,
  onChangePaymentMode,
  onChangeWarrantyMonths,
  onChangeCustomGrandTotalPaise,
  onBackToCatalog,
  onGenerateBill,
}) => {
  const { t } = useLanguage();
  const scrollRef = useRef<any>(null);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [customerSectionY, setCustomerSectionY] = useState(220);
  const [totalSectionY, setTotalSectionY] = useState(500);
  const [lastFocusedY, setLastFocusedY] = useState(220);

  const subtotalPaise = cart.reduce(
    (sum, item) => sum + item.qty * item.sellPricePaise,
    0
  );

  let gstPaise = 0;
  let computedTotalPaise = subtotalPaise;

  if (enableGst && gstRatePercent > 0) {
    if (gstType === 'inclusive') {
      gstPaise = Math.round(
        subtotalPaise - subtotalPaise / (1 + gstRatePercent / 100)
      );
      computedTotalPaise = subtotalPaise;
    } else {
      gstPaise = Math.round((subtotalPaise * gstRatePercent) / 100);
      computedTotalPaise = subtotalPaise + gstPaise;
    }
  }

  const effectiveTotalPaise =
    customGrandTotalPaise !== null ? customGrandTotalPaise : computedTotalPaise;

  const [isEditingTotal, setIsEditingTotal] = useState(false);
  const [totalDraft, setTotalDraft] = useState(
    String(Math.round(effectiveTotalPaise / 100))
  );

  useEffect(() => {
    if (!isEditingTotal) {
      setTotalDraft(String(Math.round(effectiveTotalPaise / 100)));
    }
  }, [effectiveTotalPaise, isEditingTotal]);

  const liftFieldAboveKeyboard = (targetY: number, kbHeight: number) => {
    const safeKb = kbHeight > 0 ? kbHeight : 310;
    const desiredOffset = Math.max(0, targetY - safeKb + 110);
    setTimeout(() => {
      if (scrollRef.current && typeof scrollRef.current.scrollTo === 'function') {
        scrollRef.current.scrollTo({
          y: desiredOffset,
          animated: true,
        });
      }
    }, 60);
  };

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const h = e?.endCoordinates?.height || 0;
      setKeyboardHeight(h);
      liftFieldAboveKeyboard(lastFocusedY, h);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [lastFocusedY]);

  const applyTotalEdit = () => {
    const cleaned = totalDraft.replace(/[^0-9.]/g, '');
    const parsed = parseFloat(cleaned);
    if (Number.isNaN(parsed) || parsed < 0) {
      setTotalDraft(String(Math.round(computedTotalPaise / 100)));
      onChangeCustomGrandTotalPaise(null);
      setIsEditingTotal(false);
      return;
    }
    const nextPaise = Math.round(parsed * 100);
    onChangeCustomGrandTotalPaise(
      nextPaise === computedTotalPaise ? null : nextPaise
    );
    setTotalDraft(String(Math.round(nextPaise / 100)));
    setIsEditingTotal(false);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom:
              keyboardHeight > 0 ? keyboardHeight + 150 : 130,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onBackToCatalog}
          style={styles.backLink}
        >
          <ArrowLeft size={16} color={tokens.accent} />
          <Text style={[styles.backLinkText, { color: tokens.accent }]}>
            {t('Add More Items', 'सामान और जोड़ें')}
          </Text>
        </TouchableOpacity>

        {/* Selected Items — Default Set Rate */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
            {t('Invoice Items', 'बिल के सामान')} ({cart.length})
          </Text>

          {cart.map((item) => {
            const lineTotalPaise = item.qty * item.sellPricePaise;
            return (
              <DashboardCard
                key={item.productId}
                tokens={tokens}
                style={styles.itemCard}
              >
                <View style={styles.itemHeader}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.itemName, { color: tokens.textPrimary }]}
                    >
                      {item.name}
                    </Text>
                    <Text style={[styles.itemSub, { color: tokens.textMuted }]}>
                      {formatRupees(item.sellPricePaise, true)} /{' '}
                      {item.unit || 'pc'} • Stock: {item.availableStock}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => onRemoveItem(item.productId)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Trash2 size={16} color="#DC2626" />
                  </TouchableOpacity>
                </View>

                <View style={styles.itemFooter}>
                  <View
                    style={[
                      styles.qtyControl,
                      { backgroundColor: tokens.subtleBg },
                    ]}
                  >
                    <TouchableOpacity
                      onPress={() => onUpdateQty(item.productId, -1)}
                      style={styles.qtyBox}
                    >
                      <Minus size={13} color={tokens.textPrimary} />
                    </TouchableOpacity>
                    <Text style={[styles.qtyText, { color: tokens.textPrimary }]}>
                      {item.qty}
                    </Text>
                    <TouchableOpacity
                      onPress={() => onUpdateQty(item.productId, 1)}
                      disabled={item.qty >= item.availableStock}
                      style={[
                        styles.qtyBox,
                        item.qty >= item.availableStock && { opacity: 0.3 },
                      ]}
                    >
                      <Plus size={13} color={tokens.textPrimary} />
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.lineTotal, { color: tokens.textPrimary }]}>
                    {formatRupees(lineTotalPaise, true)}
                  </Text>
                </View>
              </DashboardCard>
            );
          })}
        </View>

        {/* Customer Details — Name Required by default, Walk-in button toggles */}
        <View
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setCustomerSectionY(y);
          }}
        >
          <DashboardCard tokens={tokens} style={styles.formCard}>
            <View style={styles.custHeaderRow}>
              <Text style={[styles.cardTitle, { color: tokens.textPrimary }]}>
                {t('Customer Details', 'ग्राहक विवरण')}
              </Text>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onToggleWalkIn}
                style={[
                  styles.walkInBtn,
                  {
                    backgroundColor: isWalkInCustomer
                      ? tokens.accent
                      : tokens.subtleBg,
                    borderColor: isWalkInCustomer
                      ? tokens.accent
                      : tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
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

            {!isWalkInCustomer ? (
              <View style={styles.inputsRow}>
                <TextInput
                  value={customerName}
                  onChangeText={onChangeCustomerName}
                  onFocus={() => {
                    setLastFocusedY(customerSectionY);
                    liftFieldAboveKeyboard(customerSectionY, keyboardHeight);
                  }}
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
                      borderColor: !customerName.trim()
                        ? tokens.cardBorder
                        : tokens.accent,
                      borderWidth: tokens.hairlineWidth,
                    },
                  ]}
                />
                <TextInput
                  value={customerPhone}
                  onChangeText={onChangeCustomerPhone}
                  onFocus={() => {
                    const y = customerSectionY + 56;
                    setLastFocusedY(y);
                    liftFieldAboveKeyboard(y, keyboardHeight);
                  }}
                  keyboardType="phone-pad"
                  maxLength={10}
                  placeholder={t(
                    'Phone Number (optional, 10 digits)',
                    'मोबाइल नंबर (वैकल्पिक, 10 अंक)'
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
              </View>
            ) : (
              <Text style={[styles.walkInHint, { color: tokens.textMuted }]}>
                {t(
                  'Walk-in Customer active: Billing without customer name or phone.',
                  'Walk-in Customer चालू है: बिना नाम या नंबर के बिल बन जाएगा।'
                )}
              </Text>
            )}
          </DashboardCard>
        </View>

        {/* Payment & Warranty */}
        <DashboardCard tokens={tokens} style={styles.formCard}>
          <Text style={[styles.cardTitle, { color: tokens.textPrimary }]}>
            {t('Payment Mode', 'भुगतान माध्यम')}
          </Text>

          <View style={styles.paymentGrid}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onChangePaymentMode('UPI')}
              style={[
                styles.payChoice,
                {
                  backgroundColor:
                    paymentMode === 'UPI' ? tokens.accent : tokens.subtleBg,
                },
              ]}
            >
              <Smartphone
                size={16}
                color={paymentMode === 'UPI' ? '#FFFFFF' : tokens.textPrimary}
              />
              <Text
                style={[
                  styles.payChoiceText,
                  {
                    color: paymentMode === 'UPI' ? '#FFFFFF' : tokens.textPrimary,
                  },
                ]}
              >
                UPI
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onChangePaymentMode('Cash')}
              style={[
                styles.payChoice,
                {
                  backgroundColor:
                    paymentMode === 'Cash' ? tokens.accent : tokens.subtleBg,
                },
              ]}
            >
              <Banknote
                size={16}
                color={paymentMode === 'Cash' ? '#FFFFFF' : tokens.textPrimary}
              />
              <Text
                style={[
                  styles.payChoiceText,
                  {
                    color: paymentMode === 'Cash' ? '#FFFFFF' : tokens.textPrimary,
                  },
                ]}
              >
                {t('Cash', 'कैश')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 8, marginTop: 4 }}>
            <View style={styles.rowAlign}>
              <ShieldCheck size={16} color={tokens.accent} />
              <Text
                style={[
                  styles.cardTitle,
                  { color: tokens.textPrimary, marginBottom: 0 },
                ]}
              >
                {t('Warranty Duration', 'वारंटी अवधि')}
              </Text>
            </View>

            <View style={styles.warrantyRow}>
              {[0, 6, 12, 24].map((m) => {
                const isSel = warrantyMonths === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => onChangeWarrantyMonths(m)}
                    style={[
                      styles.warChip,
                      {
                        backgroundColor: isSel
                          ? tokens.accent
                          : tokens.subtleBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.warText,
                        {
                          color: isSel ? '#FFFFFF' : tokens.textSecondary,
                          fontWeight: isSel ? '700' : '600',
                        },
                      ]}
                    >
                      {m === 0 ? t('None', 'कोई नहीं') : `${m} ${t('Mo', 'माह')}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </DashboardCard>

        {/* Bill Breakdown + Clean Editable Total Box */}
        <View
          onLayout={(e) => {
            setTotalSectionY(e.nativeEvent.layout.y);
          }}
        >
          <DashboardCard tokens={tokens} style={styles.formCard}>
            <Text style={[styles.cardTitle, { color: tokens.textPrimary }]}>
              {t('Bill Breakdown', 'बिल गणना')}
            </Text>

            <View style={styles.calcRow}>
              <Text style={[styles.calcLabel, { color: tokens.textSecondary }]}>
                {t('Subtotal', 'सामान कुल')}
              </Text>
              <Text style={[styles.calcVal, { color: tokens.textPrimary }]}>
                {formatRupees(subtotalPaise, true)}
              </Text>
            </View>

            {enableGst && gstRatePercent > 0 && (
              <View style={styles.calcRow}>
                <Text style={[styles.calcLabel, { color: tokens.textSecondary }]}>
                  GST ({gstRatePercent}%){' '}
                  {gstType === 'inclusive'
                    ? `(${t('Included', 'शामिल')})`
                    : ''}
                </Text>
                <Text style={[styles.calcVal, { color: tokens.textPrimary }]}>
                  {formatRupees(gstPaise, true)}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.calcDivider,
                { backgroundColor: tokens.cardBorder },
              ]}
            />

            <View style={styles.mainTotalRow}>
              <View style={{ gap: 3 }}>
                <Text style={[styles.grandLabel, { color: tokens.textPrimary }]}>
                  {t('Grand Total', 'कुल देय राशि')}
                </Text>
                {customGrandTotalPaise !== null && (
                  <TouchableOpacity
                    onPress={() => {
                      onChangeCustomGrandTotalPaise(null);
                      setIsEditingTotal(false);
                    }}
                  >
                    <Text style={[styles.resetLink, { color: tokens.accent }]}>
                      {t('Reset auto total', 'ऑटो कुल पर रीसेट')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {isEditingTotal ? (
                <View style={styles.totalEditBox}>
                  <Text
                    style={[
                      styles.rupeePrefix,
                      { color: tokens.textSecondary },
                    ]}
                  >
                    ₹
                  </Text>
                  <TextInput
                    value={totalDraft}
                    onChangeText={(txt) =>
                      setTotalDraft(txt.replace(/[^0-9.]/g, ''))
                    }
                    onFocus={() => {
                      setLastFocusedY(totalSectionY);
                      liftFieldAboveKeyboard(totalSectionY, keyboardHeight);
                    }}
                    onBlur={applyTotalEdit}
                    onSubmitEditing={applyTotalEdit}
                    keyboardType="numeric"
                    autoFocus
                    style={[
                      styles.totalInput,
                      {
                        backgroundColor: tokens.subtleBg,
                        color: tokens.textPrimary,
                        borderColor: tokens.accent,
                        borderWidth: 1.5,
                      },
                    ]}
                  />
                  <TouchableOpacity
                    onPress={applyTotalEdit}
                    style={[styles.donePill, { backgroundColor: tokens.accent }]}
                  >
                    <Text style={styles.donePillText}>{t('Save', 'सेव')}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.totalDisplayRight}>
                  <Text style={[styles.grandVal, { color: tokens.accent }]}>
                    {formatRupees(effectiveTotalPaise, true)}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      setTotalDraft(
                        String(Math.round(effectiveTotalPaise / 100))
                      );
                      setIsEditingTotal(true);
                      setLastFocusedY(totalSectionY);
                      liftFieldAboveKeyboard(totalSectionY, keyboardHeight);
                    }}
                    style={[
                      styles.editTotalBtn,
                      {
                        backgroundColor: tokens.subtleBg,
                        borderColor: tokens.cardBorder,
                        borderWidth: tokens.hairlineWidth,
                      },
                    ]}
                  >
                    <Edit3 size={13} color={tokens.textPrimary} />
                    <Text
                      style={[styles.editBtnLabel, { color: tokens.textPrimary }]}
                    >
                      {t('Edit', 'बदलें')}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </DashboardCard>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={isSaving || cart.length === 0}
          onPress={onGenerateBill}
          style={[
            styles.generateBtn,
            { backgroundColor: tokens.accent },
            (isSaving || cart.length === 0) && { opacity: 0.6 },
          ]}
        >
          <FileCheck2 size={18} color="#FFFFFF" />
          <Text style={styles.generateBtnText}>
            {isSaving
              ? t('Generating Bill...', 'बिल बन रहा है...')
              : t('Generate Invoice', 'बिल जारी करें')}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 4,
    gap: 14,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  itemCard: {
    padding: 12,
    gap: 8,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  itemName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  itemSub: {
    fontSize: 11.5,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    gap: 4,
    padding: 2,
  },
  qtyBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 13,
    fontWeight: '800',
    minWidth: 20,
    textAlign: 'center',
  },
  lineTotal: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  formCard: {
    padding: 14,
    gap: 10,
  },
  custHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  walkInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  walkInText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  walkInHint: {
    fontSize: 12,
    lineHeight: 17,
  },
  inputsRow: {
    gap: 8,
  },
  input: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  paymentGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  payChoice: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payChoiceText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  warrantyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  warChip: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warText: {
    fontSize: 11.5,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calcLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  calcVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  calcDivider: {
    height: 1,
    marginVertical: 4,
  },
  mainTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  grandLabel: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  resetLink: {
    fontSize: 11,
    fontWeight: '700',
  },
  totalDisplayRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  grandVal: {
    fontSize: 19,
    fontWeight: '800',
  },
  editTotalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  editBtnLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  totalEditBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rupeePrefix: {
    fontSize: 15,
    fontWeight: '800',
  },
  totalInput: {
    width: 108,
    height: 40,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 14.5,
    fontWeight: '800',
    textAlign: 'right',
  },
  donePill: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donePillText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  generateBtn: {
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  generateBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});