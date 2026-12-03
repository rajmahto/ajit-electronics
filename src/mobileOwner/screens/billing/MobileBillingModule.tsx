import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { useInventory, PaymentMode } from '../../../context/InventoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import { BillingHeader } from './BillingHeader';
import { ProductCatalogStep } from './ProductCatalogStep';
import { CartReviewStep } from './CartReviewStep';
import { InvoiceSuccessStep } from './InvoiceSuccessStep';
import { BillHistoryModal } from './BillHistoryModal';
import { QuickItemModal } from './QuickItemModal';
import type {
  BillingStep,
  GeneratedInvoiceSummary,
  MobileCartItem,
} from './types';

interface Props {
  tokens: MobileThemeTokens;
}

const SETTINGS_STORAGE_KEY = 'ajit_enterprises_master_settings_v1';

interface BillingSettingsState {
  enableGst: boolean;
  gstRatePercent: number;
  gstType: 'inclusive' | 'exclusive';
  defaultWarrantyMonths: number;
}

const loadBillingSettings = (): BillingSettingsState => {
  const fallback: BillingSettingsState = {
    enableGst: false,
    gstRatePercent: 18,
    gstType: 'exclusive',
    defaultWarrantyMonths: 12,
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          enableGst: Boolean(parsed?.enableGst ?? fallback.enableGst),
          gstRatePercent: Number(
            parsed?.gstRatePercent ?? fallback.gstRatePercent
          ),
          gstType: parsed?.gstType === 'inclusive' ? 'inclusive' : 'exclusive',
          defaultWarrantyMonths: Number(
            parsed?.defaultWarrantyMonths ?? fallback.defaultWarrantyMonths
          ),
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return fallback;
};

export const MobileBillingModule: React.FC<Props> = ({ tokens }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;

  const items: any[] = Array.isArray(invCtx?.items) ? invCtx.items : [];
  const bills: any[] = Array.isArray(invCtx?.bills) ? invCtx.bills : [];
  const recordSaleAndBill = invCtx?.recordSaleAndBill;
  const addNewProduct = invCtx?.addNewProduct;

  const settings = useMemo(() => loadBillingSettings(), []);

  const [step, setStep] = useState<BillingStep>('catalog');
  const [cart, setCart] = useState<MobileCartItem[]>([]);
  const [isWalkInCustomer, setIsWalkInCustomer] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [warrantyMonths, setWarrantyMonths] = useState<number>(
    settings.defaultWarrantyMonths || 12
  );
  const [customGrandTotalPaise, setCustomGrandTotalPaise] = useState<
    number | null
  >(null);
  const [paidRupeesText, setPaidRupeesText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [completedInvoice, setCompletedInvoice] =
    useState<GeneratedInvoiceSummary | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [quickItemModalOpen, setQuickItemModalOpen] = useState(false);

  const getProductSellPaise = (product: any): number => {
    if (Number(product?.sellPricePaise || 0) > 0) {
      return Number(product.sellPricePaise);
    }
    const rs = Number(product?.sellPriceRupees ?? product?.sellRateRupees ?? 0);
    return Math.round(rs * 100);
  };

  const getProductCostPaise = (product: any): number => {
    if (Number(product?.costPricePaise || 0) > 0) {
      return Number(product.costPricePaise);
    }
    const rs = Number(product?.costPriceRupees ?? product?.costRateRupees ?? 0);
    return Math.round(rs * 100);
  };

  const handleAddToCart = (product: any) => {
    const stock = Number(product.currentStock || 0);
    if (stock <= 0) return;

    setCustomGrandTotalPaise(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id);
      if (existing) {
        if (existing.qty >= stock) return prev;
        return prev.map((c) =>
          c.productId === product.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          brand: product.brand || 'Generic',
          category: product.category || 'wiring',
          unit: product.unit || 'pcs',
          costPricePaise: getProductCostPaise(product),
          sellPricePaise: getProductSellPaise(product),
          availableStock: stock,
          qty: 1,
          warrantyMonths: Number(
            product.warrantyMonths ?? settings.defaultWarrantyMonths ?? 12
          ),
        },
      ];
    });
  };

  const handleAddQuickItem = (payload: {
    name: string;
    sellRateRupees: number;
    qty: number;
    unit: string;
  }) => {
    const quickId = `quick-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const sellPricePaise = Math.round(payload.sellRateRupees * 100);

    setCustomGrandTotalPaise(null);
    setCart((prev) => [
      ...prev,
      {
        productId: quickId,
        name: payload.name,
        brand: 'Generic',
        category: 'other',
        unit: payload.unit || 'pcs',
        costPricePaise: 0,
        sellPricePaise,
        availableStock: payload.qty,
        qty: payload.qty,
        warrantyMonths: settings.defaultWarrantyMonths || 12,
        isQuickItem: true,
        quality: 'Pending Details',
      },
    ]);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCustomGrandTotalPaise(null);
    setCart((prev) => {
      return prev
        .map((c) => {
          if (c.productId !== productId) return c;
          const next = c.qty + delta;
          if (next <= 0) return null;
          if (!c.isQuickItem && next > c.availableStock) return c;
          return {
            ...c,
            qty: next,
            availableStock: c.isQuickItem ? next : c.availableStock,
          };
        })
        .filter(Boolean) as MobileCartItem[];
    });
  };

  const handleRemoveItem = (productId: string) => {
    setCustomGrandTotalPaise(null);
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  const subtotalPaise = useMemo(
    () => cart.reduce((s, c) => s + c.qty * c.sellPricePaise, 0),
    [cart]
  );

  const computedTotalPaise = useMemo(() => {
    if (
      settings.enableGst &&
      settings.gstRatePercent > 0 &&
      settings.gstType !== 'inclusive'
    ) {
      return (
        subtotalPaise +
        Math.round((subtotalPaise * settings.gstRatePercent) / 100)
      );
    }
    return subtotalPaise;
  }, [subtotalPaise, settings]);

  const finalPreviewTotalPaise =
    customGrandTotalPaise !== null ? customGrandTotalPaise : computedTotalPaise;

  useEffect(() => {
    setPaidRupeesText(String(Math.round(finalPreviewTotalPaise / 100)));
  }, [finalPreviewTotalPaise]);

  const parsedPaidPaise = useMemo(() => {
    const raw = parseFloat(paidRupeesText || '0');
    if (Number.isNaN(raw) || raw <= 0) return 0;
    return Math.min(finalPreviewTotalPaise, Math.round(raw * 100));
  }, [paidRupeesText, finalPreviewTotalPaise]);

  const parsedDuePaise = Math.max(0, finalPreviewTotalPaise - parsedPaidPaise);

  const ensureQuickItemInInventory = (
    line: MobileCartItem,
    effectiveSellRupees: number
  ): string => {
    if (!line.isQuickItem) return line.productId;

    const existing = items.find(
      (it: any) =>
        String(it.name || '').trim().toLowerCase() ===
        line.name.trim().toLowerCase()
    );
    if (existing?.id) return existing.id;

    let createdId = line.productId;
    if (typeof addNewProduct === 'function') {
      const res = addNewProduct({
        name: line.name,
        brand: 'Generic',
        imageUri: '',
        category: 'other',
        customCategory: 'Other',
        quality: 'Pending Details',
        unit: line.unit || 'pcs',
        costRupees: 0,
        sellRupees: effectiveSellRupees,
        openingStock: line.qty,
        warrantyMonths: line.warrantyMonths,
      });
      if (res?.item?.id) {
        createdId = res.item.id;
      } else if (res?.id) {
        createdId = res.id;
      }
    }

    if (typeof invCtx?.setItems === 'function') {
      invCtx.setItems((prev: any[]) => {
        if (!Array.isArray(prev)) return prev;
        return prev.map((it) => {
          const matchesCreated =
            it.id === createdId ||
            (String(it.name || '').trim().toLowerCase() ===
              line.name.trim().toLowerCase() &&
              it.needsDetails !== false);
          if (!matchesCreated) return it;
          if (it.id === createdId || !createdId.startsWith('quick-')) {
            createdId = it.id;
          }
          return {
            ...it,
            needsDetails: true,
            sellPricePaise: Math.round(effectiveSellRupees * 100),
            currentStock: Math.max(Number(it.currentStock || 0), line.qty),
          };
        });
      });
    }

    return createdId;
  };

  const executeBillGeneration = async () => {
    if (cart.length === 0 || isSaving) return;
    setConfirmModalVisible(false);

    const cleanName = customerName.trim();
    const cleanPhoneDigits = customerPhone.replace(/\D/g, '');
    const paidPaise = parsedPaidPaise;
    const duePaise = parsedDuePaise;

    setIsSaving(true);

    try {
      let gstPaise = 0;
      if (settings.enableGst && settings.gstRatePercent > 0) {
        if (settings.gstType === 'inclusive') {
          gstPaise = Math.round(
            subtotalPaise - subtotalPaise / (1 + settings.gstRatePercent / 100)
          );
        } else {
          gstPaise = Math.round((subtotalPaise * settings.gstRatePercent) / 100);
        }
      }

      const scaleFactor =
        subtotalPaise > 0 && customGrandTotalPaise !== null
          ? finalPreviewTotalPaise / subtotalPaise
          : 1;

      let firstBillNo = '';
      const invoiceLineItems = [];

      for (const line of cart) {
        const effectiveLinePaise = Math.round(
          line.qty * line.sellPricePaise * scaleFactor
        );
        const rateRupees = effectiveLinePaise / Math.max(1, line.qty) / 100;
        const resolvedProductId = ensureQuickItemInInventory(line, rateRupees);

        const res = recordSaleAndBill({
          productId: resolvedProductId,
          qty: line.qty,
          sellRateRupees: rateRupees,
          paymentMode,
          customerName: isWalkInCustomer ? undefined : cleanName,
          customerPhone: cleanPhoneDigits || undefined,
          warrantyMonths,
        });

        if (!res?.ok) {
          throw new Error(res?.message || 'Failed to save bill record');
        }

        if (!firstBillNo && res.bill?.billNo) {
          firstBillNo = res.bill.billNo;
        }

        invoiceLineItems.push({
          name: line.name,
          brand: line.brand,
          qty: line.qty,
          sellPricePaise: Math.round(effectiveLinePaise / Math.max(1, line.qty)),
          totalPaise: effectiveLinePaise,
        });
      }

      if (typeof invCtx?.setBills === 'function') {
        invCtx.setBills((prev: any[]) => {
          if (!Array.isArray(prev) || prev.length === 0) return prev;
          return prev.map((b, idx) =>
            idx === 0 || b.billNo === firstBillNo
              ? {
                  ...b,
                  paidPaise,
                  duePaise,
                  paymentStatus:
                    duePaise === 0
                      ? 'Paid'
                      : paidPaise > 0
                        ? 'Partial Udhari'
                        : 'Full Udhari',
                }
              : b
          );
        });
      }

      setCompletedInvoice({
        billNo: firstBillNo || `AE-${Date.now().toString().slice(-6)}`,
        items: invoiceLineItems,
        subtotalPaise,
        gstPaise,
        grandTotalPaise: finalPreviewTotalPaise,
        paidPaise,
        duePaise,
        customerName: isWalkInCustomer
          ? t('Walk-in Customer', 'दुकान ग्राहक')
          : cleanName,
        customerPhone: cleanPhoneDigits,
        paymentMode,
        dateLabel: new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        warrantyMonths,
      });

      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setCustomGrandTotalPaise(null);
      setPaidRupeesText('');
      setStep('success');
    } catch (err: any) {
      Alert.alert(
        t('Billing Error', 'बिलिंग त्रुटि'),
        err?.message ||
          t(
            'Could not complete sale. Cart is preserved.',
            'बिक्री पूरी नहीं हो सकी। सामान सुरक्षित है।'
          )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerateBill = () => {
    if (cart.length === 0 || isSaving) return;

    const cleanName = customerName.trim();
    const cleanPhoneDigits = customerPhone.replace(/\D/g, '');

    if (!isWalkInCustomer) {
      if (!cleanName) {
        Alert.alert(
          t('Customer Name Required', 'ग्राहक का नाम आवश्यक है'),
          t(
            'Please enter Customer Name or tap Walk-in Customer.',
            'कृपया ग्राहक का नाम डालें या Walk-in Customer बटन दबाएं।'
          )
        );
        return;
      }
      if (cleanPhoneDigits.length > 0 && cleanPhoneDigits.length !== 10) {
        Alert.alert(
          t('Invalid Phone', 'अमान्य मोबाइल नंबर'),
          t(
            'Please enter a valid 10-digit mobile number or leave it blank.',
            '10 अंकों का सही मोबाइल नंबर डालें या खाली छोड़ें।'
          )
        );
        return;
      }
    } else if (cleanPhoneDigits.length > 0 && cleanPhoneDigits.length !== 10) {
      Alert.alert(
        t('Invalid Phone', 'अमान्य मोबाइल नंबर'),
        t(
          'Please enter a valid 10-digit mobile number or leave it blank.',
          '10 अंकों का सही मोबाइल नंबर डालें या खाली छोड़ें।'
        )
      );
      return;
    }

    for (const c of cart) {
      if (c.isQuickItem) continue;
      const freshItem = items.find((it: any) => it.id === c.productId);
      const stock = Number(freshItem?.currentStock ?? c.availableStock);
      if (stock < c.qty) {
        Alert.alert(
          t('Insufficient Stock', 'स्टॉक कम है'),
          `${c.name}: ${t('Available', 'उपलब्ध')} ${stock}, ${t('Selected', 'चयनित')} ${c.qty}`
        );
        return;
      }
    }

    setConfirmModalVisible(true);
  };

  const handleCreateNew = () => {
    setCompletedInvoice(null);
    setCustomGrandTotalPaise(null);
    setStep('catalog');
  };

  const displayCustomer = isWalkInCustomer
    ? t('Walk-in Customer', 'दुकान ग्राहक')
    : customerName.trim() || t('Walk-in Customer', 'दुकान ग्राहक');

  return (
    <View style={styles.container}>
      <BillingHeader
        tokens={tokens}
        currentStep={step}
        cartCount={cart.reduce((s, c) => s + c.qty, 0)}
        onOpenCart={() => setStep('cart')}
        onOpenHistory={() => setShowHistoryModal(true)}
      />

      {step !== 'success' && (
        <View style={styles.quickStrip}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setQuickItemModalOpen(true)}
            style={[
              styles.quickBtn,
              {
                backgroundColor: tokens.cardBg,
                borderColor: tokens.cardBorder,
                borderWidth: tokens.hairlineWidth,
              },
            ]}
          >
            <Sparkles size={14} color={tokens.accent} />
            <Text style={[styles.quickBtnText, { color: tokens.textPrimary }]}>
              {t('+ Quick Unlisted Item', '+ क्विक नया सामान')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 'catalog' && (
        <ProductCatalogStep
          tokens={tokens}
          items={items}
          cart={cart}
          onAddToCart={handleAddToCart}
          onUpdateQty={handleUpdateQty}
          onProceedToCart={() => setStep('cart')}
        />
      )}

      {step === 'cart' && (
        <CartReviewStep
          tokens={tokens}
          cart={cart}
          isWalkInCustomer={isWalkInCustomer}
          customerName={customerName}
          customerPhone={customerPhone}
          paymentMode={paymentMode}
          warrantyMonths={warrantyMonths}
          enableGst={settings.enableGst}
          gstRatePercent={settings.gstRatePercent}
          gstType={settings.gstType}
          customGrandTotalPaise={customGrandTotalPaise}
          paidRupeesText={paidRupeesText}
          isSaving={isSaving}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onToggleWalkIn={() => setIsWalkInCustomer((v) => !v)}
          onChangeCustomerName={setCustomerName}
          onChangeCustomerPhone={setCustomerPhone}
          onChangePaymentMode={setPaymentMode}
          onChangeWarrantyMonths={setWarrantyMonths}
          onChangeCustomGrandTotalPaise={setCustomGrandTotalPaise}
          onChangePaidRupeesText={setPaidRupeesText}
          onBackToCatalog={() => setStep('catalog')}
          onGenerateBill={handleGenerateBill}
        />
      )}

      {step === 'success' && completedInvoice && (
        <InvoiceSuccessStep
          tokens={tokens}
          invoice={completedInvoice}
          onCreateNewBill={handleCreateNew}
        />
      )}

      <QuickItemModal
        visible={quickItemModalOpen}
        tokens={tokens}
        onClose={() => setQuickItemModalOpen(false)}
        onAddQuickItem={handleAddQuickItem}
      />

      <BillHistoryModal
        visible={showHistoryModal}
        tokens={tokens}
        bills={bills}
        onClose={() => setShowHistoryModal(false)}
      />

      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <DashboardCard tokens={tokens} style={styles.confirmCard}>
            <Text style={[styles.confirmTitle, { color: tokens.textPrimary }]}>
              {t('Confirm Bill Generation', 'बिल बनाने की पुष्टि करें')}
            </Text>

            <View
              style={[
                styles.confirmBox,
                {
                  backgroundColor: tokens.subtleBg,
                  borderColor: tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            >
              <View style={styles.confirmRow}>
                <Text style={[styles.confirmKey, { color: tokens.textMuted }]}>
                  {t('Customer', 'ग्राहक')}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.confirmVal, { color: tokens.textPrimary }]}
                >
                  {displayCustomer}
                </Text>
              </View>

              <View style={styles.confirmRow}>
                <Text style={[styles.confirmKey, { color: tokens.textMuted }]}>
                  {t('Items', 'सामान')}
                </Text>
                <Text style={[styles.confirmVal, { color: tokens.textPrimary }]}>
                  {cart.length}
                </Text>
              </View>

              <View style={styles.confirmRow}>
                <Text style={[styles.confirmKey, { color: tokens.textMuted }]}>
                  {t('Payment', 'भुगतान')}
                </Text>
                <Text style={[styles.confirmVal, { color: tokens.textPrimary }]}>
                  {paymentMode}
                </Text>
              </View>

              <View
                style={[
                  styles.confirmDivider,
                  { backgroundColor: tokens.cardBorder },
                ]}
              />

              <View style={styles.confirmRow}>
                <Text
                  style={[styles.confirmTotalKey, { color: tokens.textPrimary }]}
                >
                  {t('Total Amount', 'कुल राशि')}
                </Text>
                <Text
                  style={[styles.confirmTotalVal, { color: tokens.accent }]}
                >
                  {formatRupees(finalPreviewTotalPaise, true)}
                </Text>
              </View>

              <View style={styles.confirmRow}>
                <Text style={[styles.confirmKey, { color: tokens.textMuted }]}>
                  {t('Paid Now', 'अभी जमा')}
                </Text>
                <Text style={[styles.confirmVal, { color: '#059669' }]}>
                  {formatRupees(parsedPaidPaise, true)}
                </Text>
              </View>

              <View style={styles.confirmRow}>
                <Text style={[styles.confirmKey, { color: tokens.textMuted }]}>
                  {t('Udhari', 'उधारी')}
                </Text>
                <Text
                  style={[
                    styles.confirmVal,
                    { color: parsedDuePaise > 0 ? '#DC2626' : '#059669' },
                  ]}
                >
                  {formatRupees(parsedDuePaise, true)}
                </Text>
              </View>
            </View>

            <View style={styles.confirmActions}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setConfirmModalVisible(false)}
                style={[
                  styles.cancelBtn,
                  {
                    backgroundColor: tokens.subtleBg,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              >
                <Text
                  style={[styles.cancelBtnText, { color: tokens.textPrimary }]}
                >
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  void executeBillGeneration();
                }}
                style={[styles.okBtn, { backgroundColor: tokens.accent }]}
              >
                <Text style={styles.okBtnText}>
                  {t('Confirm Bill', 'बिल पक्का करें')}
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
  quickStrip: {
    paddingHorizontal: 18,
    paddingBottom: 6,
    flexDirection: 'row',
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  confirmCard: {
    padding: 18,
    gap: 14,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  confirmBox: {
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  confirmKey: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  confirmVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  confirmDivider: {
    height: 1,
    marginVertical: 2,
  },
  confirmTotalKey: {
    fontSize: 14,
    fontWeight: '800',
  },
  confirmTotalVal: {
    fontSize: 17,
    fontWeight: '800',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  okBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});