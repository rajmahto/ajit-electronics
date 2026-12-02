import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  Calendar,
  Check,
  PackageCheck,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react-native';
import { useInventory } from '../../../context/InventoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  onBack: () => void;
}

export const PurchasesModuleScreen: React.FC<Props> = ({ tokens, onBack }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;

  const items: any[] = Array.isArray(invCtx?.items) ? invCtx.items : [];
  const transactions: any[] = Array.isArray(invCtx?.transactions)
    ? invCtx.transactions
    : [];
  const recordPurchase = invCtx?.recordPurchase;

  const [addModal, setAddModal] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [qtyText, setQtyText] = useState('1');
  const [rateText, setRateText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI'>('Cash');
  const [markReceived, setMarkReceived] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const purchaseHistory = useMemo(() => {
    return transactions.filter((t) => t.type === 'purchase');
  }, [transactions]);

  const totalPurchasesPaise = useMemo(() => {
    return purchaseHistory.reduce((s, p) => s + Number(p.totalPaise || 0), 0);
  }, [purchaseHistory]);

  const handleCreatePurchase = async () => {
    if (isSubmitting) return;

    if (!selectedProductId) {
      Alert.alert(t('Select Product', 'सामान चुनें'), t('Please select a product for inward stock.', 'कृपया स्टॉक आवक के लिए सामान चुनें।'));
      return;
    }

    const qty = parseInt(qtyText, 10);
    const rateRs = parseFloat(rateText);

    if (Number.isNaN(qty) || qty <= 0 || Number.isNaN(rateRs) || rateRs <= 0) {
      Alert.alert(t('Invalid Input', 'अमान्य जानकारी'), t('Enter valid quantity and purchase rate.', 'कृपया सही मात्रा और खरीद रेट दर्ज करें।'));
      return;
    }

    setIsSubmitting(true);
    try {
      if (typeof recordPurchase === 'function' && markReceived) {
        const fullNote = `${supplierName ? `Supplier: ${supplierName.trim()} • ` : ''}${noteText.trim()}`.trim();
        recordPurchase(selectedProductId, qty, rateRs, paymentMode, fullNote);
      }
      setAddModal(false);
      setSelectedProductId('');
      setSupplierName('');
      setQtyText('1');
      setRateText('');
      setNoteText('');
    } catch (err: any) {
      Alert.alert(t('Error', 'त्रुटि'), err?.message || 'Could not record purchase.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Purchases & Inward', 'खरीद व आवक')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {purchaseHistory.length} {t('entries recorded', 'प्रविष्टियां दर्ज')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            if (items.length > 0) {
              setSelectedProductId(items[0].id);
              setRateText(String(Math.round(Number(items[0].costPricePaise || 0) / 100)));
            }
            setAddModal(true);
          }}
          style={[styles.addBtn, { backgroundColor: tokens.accent }]}
        >
          <Plus size={16} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{t('New Purchase', 'नई खरीद')}</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryWrap}>
        <DashboardCard tokens={tokens} style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={[styles.sumLabel, { color: tokens.textMuted }]}>
                {t('Total Inward Stock Value', 'कुल आवक स्टॉक मूल्य')}
              </Text>
              <Text style={[styles.sumVal, { color: tokens.textPrimary }]}>
                {formatRupees(totalPurchasesPaise, true)}
              </Text>
            </View>
            <View style={[styles.sumIcon, { backgroundColor: 'rgba(5, 150, 105, 0.12)' }]}>
              <PackageCheck size={20} color="#059669" />
            </View>
          </View>
        </DashboardCard>
      </View>

      {/* Purchase List */}
      <FlatList
        data={purchaseHistory}
        keyExtractor={(p, i) => p.id || String(i)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <DashboardCard tokens={tokens} style={styles.pCard}>
            <View style={styles.pHead}>
              <Text style={[styles.pName, { color: tokens.textPrimary }]}>
                {item.productName || 'Product Inward'}
              </Text>
              <Text style={[styles.pTotal, { color: tokens.accent }]}>
                {formatRupees(Number(item.totalPaise || 0), true)}
              </Text>
            </View>

            <Text style={[styles.pMeta, { color: tokens.textSecondary }]}>
              {t('Received', 'प्राप्त')}: {item.qty} pcs @ {formatRupees(Number(item.ratePaise || 0), true)}
            </Text>

            <View style={styles.pFoot}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Calendar size={11} color={tokens.textMuted} />
                <Text style={[styles.pDate, { color: tokens.textMuted }]}>
                  {item.dateLabel || 'Today'}
                </Text>
              </View>
              <Text style={[styles.pMode, { color: tokens.textMuted }]}>
                {item.paymentMode || 'Cash'}
              </Text>
            </View>

            {Boolean(item.note) && (
              <Text numberOfLines={1} style={[styles.pNote, { color: tokens.textMuted }]}>
                {item.note}
              </Text>
            )}
          </DashboardCard>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
              {t('No purchase records logged yet.', 'अभी तक कोई खरीद दर्ज नहीं है।')}
            </Text>
          </View>
        }
      />

      {/* New Purchase Modal */}
      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAddModal(false)}>
        <SafeAreaView style={[styles.modalRoot, { backgroundColor: tokens.canvasBg }]}>
          <View style={styles.modalHead}>
            <Text style={[styles.modalTitle, { color: tokens.textPrimary }]}>
              {t('Record Stock Purchase', 'स्टॉक खरीद दर्ज करें')}
            </Text>
            <TouchableOpacity onPress={() => setAddModal(false)} style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}>
              <X size={18} color={tokens.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <DashboardCard tokens={tokens} style={styles.formCard}>
              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>
                {t('Select Product *', 'सामान चुनें *')}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.prodScroll}>
                {items.map((it) => {
                  const isSel = selectedProductId === it.id;
                  return (
                    <TouchableOpacity
                      key={it.id}
                      onPress={() => {
                        setSelectedProductId(it.id);
                        setRateText(String(Math.round(Number(it.costPricePaise || 0) / 100)));
                      }}
                      style={[
                        styles.prodPill,
                        {
                          backgroundColor: isSel ? tokens.accent : tokens.subtleBg,
                          borderColor: isSel ? tokens.accent : tokens.cardBorder,
                          borderWidth: tokens.hairlineWidth,
                        },
                      ]}
                    >
                      <Text style={[styles.prodPillText, { color: isSel ? '#FFFFFF' : tokens.textPrimary }]}>
                        {it.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>
                {t('Supplier / Vendor Name', 'सप्लायर का नाम')}
              </Text>
              <TextInput
                value={supplierName}
                onChangeText={setSupplierName}
                placeholder="e.g. Havells Wholesale, Ram Traders"
                placeholderTextColor={tokens.textMuted}
                style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}
              />

              <View style={styles.row2}>
                <View style={styles.half}>
                  <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>
                    {t('Quantity *', 'मात्रा *')}
                  </Text>
                  <TextInput
                    value={qtyText}
                    onChangeText={(t) => setQtyText(t.replace(/[^0-9]/g, ''))}
                    keyboardType="numeric"
                    style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}
                  />
                </View>

                <View style={styles.half}>
                  <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>
                    {t('Rate / Unit (₹) *', 'खरीद रेट (₹) *')}
                  </Text>
                  <TextInput
                    value={rateText}
                    onChangeText={(t) => setRateText(t.replace(/[^0-9.]/g, ''))}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={tokens.textMuted}
                    style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}
                  />
                </View>
              </View>

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>
                {t('Payment Mode', 'भुगतान माध्यम')}
              </Text>
              <View style={styles.row2}>
                {(['Cash', 'UPI'] as const).map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setPaymentMode(m)}
                    style={[
                      styles.modeChoice,
                      { backgroundColor: paymentMode === m ? tokens.accent : tokens.subtleBg },
                    ]}
                  >
                    <Text style={[styles.modeChoiceText, { color: paymentMode === m ? '#FFFFFF' : tokens.textPrimary }]}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                onPress={() => setMarkReceived((v) => !v)}
                style={styles.checkRow}
              >
                <View style={[styles.checkBox, { borderColor: tokens.accent, backgroundColor: markReceived ? tokens.accent : 'transparent' }]}>
                  {markReceived && <Check size={12} color="#FFFFFF" />}
                </View>
                <Text style={[styles.checkLabel, { color: tokens.textPrimary }]}>
                  {t('Mark as Received (Updates inventory stock immediately)', 'माल प्राप्त हो गया (स्टॉक तुरंत बढ़ जाएगा)')}
                </Text>
              </TouchableOpacity>

              <TextInput
                value={noteText}
                onChangeText={setNoteText}
                placeholder={t('Notes or invoice reference...', 'बिल संदर्भ या टिप्पणी...')}
                placeholderTextColor={tokens.textMuted}
                style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}
              />
            </DashboardCard>

            <TouchableOpacity
              onPress={handleCreatePurchase}
              disabled={isSubmitting}
              style={[styles.saveBtn, { backgroundColor: tokens.accent }, isSubmitting && { opacity: 0.6 }]}
            >
              <Check size={16} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>{t('Confirm Inward Stock', 'स्टॉक दर्ज करें')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 38, borderRadius: 12 },
  addBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  summaryWrap: { paddingHorizontal: 18, marginBottom: 8 },
  summaryCard: { padding: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sumLabel: { fontSize: 12, fontWeight: '600' },
  sumVal: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  sumIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 130, gap: 10 },
  pCard: { padding: 12, gap: 6 },
  pHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pName: { fontSize: 14, fontWeight: '700', flex: 1 },
  pTotal: { fontSize: 14, fontWeight: '800' },
  pMeta: { fontSize: 12 },
  pFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  pDate: { fontSize: 11 },
  pMode: { fontSize: 11, fontWeight: '600' },
  pNote: { fontSize: 11, fontStyle: 'italic' },
  emptyBox: { paddingTop: 40, alignItems: 'center' },
  emptyText: { fontSize: 13 },
  modalRoot: { flex: 1 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  modalBody: { padding: 18, gap: 14 },
  formCard: { padding: 14, gap: 10 },
  fLabel: { fontSize: 12, fontWeight: '600' },
  prodScroll: { gap: 8, paddingVertical: 2 },
  prodPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  prodPillText: { fontSize: 12, fontWeight: '700' },
  input: { height: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 13 },
  row2: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  modeChoice: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modeChoiceText: { fontSize: 13, fontWeight: '700' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  checkBox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkLabel: { fontSize: 12, fontWeight: '600', flex: 1 },
  saveBtn: { height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});