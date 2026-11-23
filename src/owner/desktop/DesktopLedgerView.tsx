import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  ShoppingCart,
  Wallet,
  Truck,
  ArrowUpRight,
  Plus,
  CheckCircle2,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory, PaymentMode } from '../../context/InventoryContext';
import {
  SaasPalette,
  SaasCard,
  SaasPill,
  SaasButton,
  SaasField,
} from '../../components/SaasPrimitives';

export type ReceiveStatus = 'Draft' | 'Ordered' | 'Partially Received' | 'Received';

export interface SupplierProfile {
  id: string;
  name: string;
  phone: string;
  gstin: string;
  notes: string;
}

export interface PurchaseOrderRecord {
  id: string;
  purchaseNo: string;
  supplierId: string;
  supplierName: string;
  invoiceNo: string;
  productId: string;
  productName: string;
  orderedQty: number;
  receivedQty: number;
  rateRupees: number;
  totalRupees: number;
  paidRupees: number;
  paymentMode: PaymentMode;
  receiveStatus: ReceiveStatus;
  dateLabel: string;
  note: string;
}

const INITIAL_SUPPLIERS: SupplierProfile[] = [
  {
    id: 'sup-1',
    name: 'Bharat Electrical Traders',
    phone: '+91 9835001122',
    gstin: '20AABCB1234F1Z5',
    notes: 'Wires, MCB & Switchboards',
  },
  {
    id: 'sup-2',
    name: 'Eastern Lighting & Fans',
    phone: '+91 9431109988',
    gstin: '20AAECE5678G1Z2',
    notes: 'LED Panels, Bulbs & Ceiling Fans',
  },
];

export const DesktopLedgerView: React.FC<{ palette: SaasPalette }> = ({
  palette,
}) => {
  const { t } = useLanguage();
  const {
    items,
    transactions,
    recordPurchase,
    recordExpense,
    recordPaymentOut,
  } = useInventory();

  const [suppliers, setSuppliers] = useState<SupplierProfile[]>(INITIAL_SUPPLIERS);
  const [purchases, setPurchases] = useState<PurchaseOrderRecord[]>([]);

  // Quick Add Supplier
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supGstin, setSupGstin] = useState('');
  const [supNote, setSupNote] = useState('');

  // Purchase Order & Receiving Form
  const [selectedSupId, setSelectedSupId] = useState<string>(
    INITIAL_SUPPLIERS[0]?.id || 'sup-1'
  );
  const [purInvoiceNo, setPurInvoiceNo] = useState('');
  const [purProdId, setPurProdId] = useState<string>(items[0]?.id || 'p1');
  const [purQty, setPurQty] = useState<string>('5');
  const [receivedQtyInput, setReceivedQtyInput] = useState<string>('5');
  const [receiveStatus, setReceiveStatus] = useState<ReceiveStatus>('Received');
  const [purRate, setPurRate] = useState<string>('1000');
  const [purPaidAmt, setPurPaidAmt] = useState<string>('5000');
  const [purMode, setPurMode] = useState<PaymentMode>('UPI');
  const [purNote, setPurNote] = useState<string>('');

  // Expense Form
  const [expTitle, setExpTitle] = useState<string>('');
  const [expAmt, setExpAmt] = useState<string>('');
  const [expMode, setExpMode] = useState<PaymentMode>('Cash');
  const [expNote, setExpNote] = useState<string>('');

  // Payment-Out Form
  const [payParty, setPayParty] = useState<string>('');
  const [payAmt, setPayAmt] = useState<string>('');
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [payNote, setPayNote] = useState<string>('');

  const formatINRPaise = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const formatINRRupees = (rupees: number) =>
    `₹${Math.round(rupees).toLocaleString('en-IN')}`;

  const activeSupplier =
    suppliers.find((s) => s.id === selectedSupId) || suppliers[0];
  const activePurchaseProd = items.find((i) => i.id === purProdId) || items[0];

  const handleAddSupplier = () => {
    if (!supName.trim()) {
      Alert.alert(
        t('Supplier Name Required', 'सप्लायर का नाम ज़रूरी है'),
        t('Please enter supplier business name.', 'कृपया सप्लायर का नाम दर्ज करें।')
      );
      return;
    }

    const created: SupplierProfile = {
      id: `sup-${Date.now()}`,
      name: supName.trim(),
      phone: supPhone.trim(),
      gstin: supGstin.trim(),
      notes: supNote.trim(),
    };

    setSuppliers((prev) => [created, ...prev]);
    setSelectedSupId(created.id);
    setSupName('');
    setSupPhone('');
    setSupGstin('');
    setSupNote('');
    setShowAddSupplier(false);
  };

  const handleSavePurchase = () => {
    const ordQty = Number(purQty);
    const rate = Number(purRate);
    const totalRupees = ordQty * rate;
    const paid = purPaidAmt.trim() === '' ? totalRupees : Math.max(0, Number(purPaidAmt) || 0);

    let effectiveReceived = 0;
    if (receiveStatus === 'Received') {
      effectiveReceived = ordQty;
    } else if (receiveStatus === 'Partially Received') {
      effectiveReceived = Math.min(ordQty, Math.max(0, Number(receivedQtyInput) || 0));
    }

    if (
      !activePurchaseProd ||
      !Number.isFinite(ordQty) ||
      ordQty <= 0 ||
      !Number.isFinite(rate) ||
      rate <= 0
    ) {
      Alert.alert(
        t('Invalid Purchase Details', 'खरीद विवरण सही नहीं है'),
        t('Select product and enter valid quantity and rate.', 'सामान चुनें और सही मात्रा व रेट डालें।')
      );
      return;
    }

    if (receiveStatus === 'Partially Received' && effectiveReceived <= 0) {
      Alert.alert(
        t('Enter Received Qty', 'प्राप्त मात्रा दर्ज करें'),
        t('For Partially Received, enter received quantity greater than 0.', 'आंशिक प्राप्ति के लिए प्राप्त मात्रा 0 से अधिक डालें।')
      );
      return;
    }

    // Stock increases ONLY when goods are actually received
    if (effectiveReceived > 0) {
      recordPurchase(
        activePurchaseProd.id,
        effectiveReceived,
        rate,
        purMode,
        `${activeSupplier?.name || 'Supplier'} • ${purNote.trim()}`
      );
    }

    const nowLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const record: PurchaseOrderRecord = {
      id: `po-${Date.now()}`,
      purchaseNo: `PO-${Math.floor(2000 + Math.random() * 7900)}`,
      supplierId: activeSupplier?.id || 'sup-1',
      supplierName: activeSupplier?.name || 'Supplier',
      invoiceNo: purInvoiceNo.trim() || '-',
      productId: activePurchaseProd.id,
      productName: activePurchaseProd.name,
      orderedQty: ordQty,
      receivedQty: effectiveReceived,
      rateRupees: rate,
      totalRupees,
      paidRupees: Math.min(totalRupees, paid),
      paymentMode: purMode,
      receiveStatus,
      dateLabel: nowLabel,
      note: purNote.trim(),
    };

    setPurchases((prev) => [record, ...prev]);
    setPurInvoiceNo('');
    setPurNote('');

    Alert.alert(
      t('Purchase Saved', 'खरीद दर्ज हुई'),
      effectiveReceived > 0
        ? t(
            `Stock increased by ${effectiveReceived} ${activePurchaseProd.unit}.`,
            `${effectiveReceived} ${activePurchaseProd.unit} स्टॉक जुड़ गया।`
          )
        : t(
            `Saved as ${receiveStatus}. Stock will increase when received.`,
            `${receiveStatus} के रूप में सेव हुआ। माल मिलने पर स्टॉक बढ़ेगा।`
          )
    );
  };

  const handleMarkFullyReceived = (poId: string) => {
    setPurchases((prev) =>
      prev.map((po) => {
        if (po.id !== poId || po.receiveStatus === 'Received') return po;
        const pendingQty = Math.max(0, po.orderedQty - po.receivedQty);
        if (pendingQty > 0) {
          recordPurchase(
            po.productId,
            pendingQty,
            po.rateRupees,
            po.paymentMode,
            `Received remaining for ${po.purchaseNo}`
          );
        }
        return {
          ...po,
          receivedQty: po.orderedQty,
          receiveStatus: 'Received',
        };
      })
    );
  };

  const handleSettleBalance = (poId: string) => {
    setPurchases((prev) =>
      prev.map((po) => {
        const due = Math.max(0, po.totalRupees - po.paidRupees);
        if (po.id !== poId || due <= 0) return po;
        recordPaymentOut(
          po.supplierName,
          due,
          po.paymentMode,
          `Balance settled for ${po.purchaseNo}`
        );
        return {
          ...po,
          paidRupees: po.totalRupees,
        };
      })
    );
  };

  const ledgerStats = useMemo(() => {
    const totalPurchasePaise = transactions
      .filter((tx) => tx.type === 'purchase')
      .reduce((s, tx) => s + tx.totalPaise, 0);
    const totalExpensePaise = transactions
      .filter((tx) => tx.type === 'expense')
      .reduce((s, tx) => s + tx.totalPaise, 0);
    const supplierPayableRupees = purchases.reduce(
      (s, po) => s + Math.max(0, po.totalRupees - po.paidRupees),
      0
    );
    return {
      totalPurchasePaise,
      totalExpensePaise,
      supplierPayableRupees,
      supplierCount: suppliers.length,
    };
  }, [transactions, purchases, suppliers.length]);

  const getReceiveTone = (status: ReceiveStatus) => {
    if (status === 'Received') return 'green';
    if (status === 'Partially Received') return 'orange';
    return 'blue';
  };

  return (
    <View style={styles.container}>
      {/* Top Summary Cards */}
      <View style={styles.kpiRow}>
        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Purchases Recorded', 'दर्ज खरीद')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.blue }]}>
            {formatINRPaise(ledgerStats.totalPurchasePaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Supplier Payable', 'सप्लायर बकाया')}
          </Text>
          <Text
            style={[
              styles.kpiVal,
              {
                color:
                  ledgerStats.supplierPayableRupees > 0
                    ? palette.warning
                    : palette.text,
              },
            ]}
          >
            {formatINRRupees(ledgerStats.supplierPayableRupees)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Shop Expenses', 'दुकान खर्च')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {formatINRPaise(ledgerStats.totalExpensePaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Active Suppliers', 'कुल सप्लायर')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {ledgerStats.supplierCount}
          </Text>
        </SaasCard>
      </View>

      {/* Purchase & Supplier Receiving Card */}
      <SaasCard palette={palette}>
        <View style={styles.headerBar}>
          <View style={styles.titleRow}>
            <ShoppingCart size={18} color={palette.blue} />
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('Purchase Order & Stock Receiving', 'खरीद ऑर्डर व स्टॉक प्राप्ति')}
            </Text>
          </View>

          <SaasButton
            title={
              showAddSupplier
                ? t('Close Supplier Form', 'फॉर्म बंद करें')
                : t('Add Supplier', 'नया सप्लायर जोड़ें')
            }
            variant="secondary"
            icon={<Plus size={15} color={palette.text} />}
            onPress={() => setShowAddSupplier((prev) => !prev)}
            palette={palette}
            style={{ height: 38, paddingVertical: 0 }}
          />
        </View>

        {showAddSupplier && (
          <View
            style={[
              styles.subBox,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <View style={styles.titleRow}>
              <Truck size={16} color={palette.blue} />
              <Text style={[styles.subTitle, { color: palette.text }]}>
                {t('Quick Add Supplier', 'नया सप्लायर दर्ज करें')}
              </Text>
            </View>
            <View style={styles.rowWrap}>
              <SaasField
                label={t('Supplier Name', 'सप्लायर का नाम')}
                placeholder="e.g. Surya Electricals"
                value={supName}
                onChangeText={setSupName}
                palette={palette}
                containerStyle={{ flex: 1.3, minWidth: 180 }}
                required
              />
              <SaasField
                label={t('Phone', 'फ़ोन नंबर')}
                placeholder="+91 98..."
                value={supPhone}
                onChangeText={setSupPhone}
                palette={palette}
                containerStyle={{ flex: 1, minWidth: 150 }}
              />
              <SaasField
                label={t('GSTIN', 'GSTIN')}
                placeholder="Optional"
                value={supGstin}
                onChangeText={setSupGstin}
                palette={palette}
                containerStyle={{ flex: 1, minWidth: 150 }}
              />
              <SaasField
                label={t('Notes', 'नोट')}
                placeholder="Items supplied"
                value={supNote}
                onChangeText={setSupNote}
                palette={palette}
                containerStyle={{ flex: 1.2, minWidth: 160 }}
              />
              <SaasButton
                title={t('Save Supplier', 'सप्लायर सेव करें')}
                onPress={handleAddSupplier}
                palette={palette}
              />
            </View>
          </View>
        )}

        {/* Supplier Selector Pills */}
        <View style={{ gap: 6 }}>
          <Text style={[styles.fieldHint, { color: palette.muted }]}>
            {t('Select Supplier:', 'सप्लायर चुनें:')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalGap}
          >
            {suppliers.map((s) => {
              const active = s.id === activeSupplier?.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.choicePill,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setSelectedSupId(s.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12.5,
                      fontWeight: '700',
                    }}
                  >
                    {s.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Product Selector Pills */}
        <View style={{ gap: 6 }}>
          <Text style={[styles.fieldHint, { color: palette.muted }]}>
            {t('Select Product:', 'सामान चुनें:')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalGap}
          >
            {items.slice(0, 14).map((it) => {
              const active = it.id === purProdId;
              return (
                <TouchableOpacity
                  key={it.id}
                  style={[
                    styles.choicePill,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setPurProdId(it.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {it.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Receiving Status Selector */}
        <View style={{ gap: 6 }}>
          <Text style={[styles.fieldHint, { color: palette.muted }]}>
            {t(
              'Receiving Status (Stock updates when received):',
              'प्राप्ति स्थिति (माल मिलने पर स्टॉक जुड़ता है):'
            )}
          </Text>
          <View style={styles.rowWrap}>
            {(
              ['Received', 'Partially Received', 'Ordered', 'Draft'] as ReceiveStatus[]
            ).map((st) => {
              const active = receiveStatus === st;
              return (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.choicePill,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setReceiveStatus(st)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.rowWrap}>
          <SaasField
            label={t('Supplier Invoice #', 'सप्लायर बिल नंबर')}
            placeholder="Optional"
            value={purInvoiceNo}
            onChangeText={setPurInvoiceNo}
            palette={palette}
            containerStyle={{ width: 165 }}
          />

          <SaasField
            label={t('Ordered Qty', 'ऑर्डर मात्रा')}
            keyboardType="numeric"
            value={purQty}
            onChangeText={(v: string) => {
              setPurQty(v);
              if (receiveStatus === 'Received') {
                setReceivedQtyInput(v);
              }
            }}
            palette={palette}
            containerStyle={{ width: 120 }}
          />

          {receiveStatus === 'Partially Received' && (
            <SaasField
              label={t('Received Qty', 'प्राप्त मात्रा')}
              keyboardType="numeric"
              value={receivedQtyInput}
              onChangeText={setReceivedQtyInput}
              palette={palette}
              containerStyle={{ width: 130 }}
            />
          )}

          <SaasField
            label={t('Purchase Rate (₹)', 'खरीद रेट (₹)')}
            keyboardType="numeric"
            value={purRate}
            onChangeText={setPurRate}
            palette={palette}
            containerStyle={{ width: 140 }}
          />

          <SaasField
            label={t('Paid Now (₹)', 'अभी दिया (₹)')}
            keyboardType="numeric"
            value={purPaidAmt}
            onChangeText={setPurPaidAmt}
            palette={palette}
            containerStyle={{ width: 140 }}
          />

          <View style={{ gap: 6 }}>
            <Text style={[styles.fieldHint, { color: palette.muted }]}>
              {t('Mode', 'माध्यम')}
            </Text>
            <View style={styles.rowWrap}>
              {(['UPI', 'Cash'] as PaymentMode[]).map((m) => {
                const active = purMode === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.modeBtn,
                      {
                        backgroundColor: active ? palette.blue : palette.cardSub,
                        borderColor: active ? palette.blue : palette.border,
                      },
                    ]}
                    onPress={() => setPurMode(m)}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : palette.text,
                        fontSize: 12.5,
                        fontWeight: '700',
                      }}
                    >
                      {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.rowWrap}>
          <SaasField
            label={t('Purchase Note', 'नोट')}
            placeholder={t('Batch / remarks...', 'बैच या नोट...')}
            value={purNote}
            onChangeText={setPurNote}
            palette={palette}
            containerStyle={{ flex: 1, minWidth: 220 }}
          />

          <SaasButton
            title={t('Save Purchase Order', 'खरीद ऑर्डर सेव करें')}
            icon={<ShoppingCart size={16} color="#FFFFFF" />}
            onPress={handleSavePurchase}
            palette={palette}
          />
        </View>
      </SaasCard>

      {/* Purchase Orders & Supplier Balance Tracking */}
      {purchases.length > 0 && (
        <SaasCard palette={palette}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {t('Purchase Orders & Supplier Balances', 'खरीद ऑर्डर व सप्लायर बकाया')} ({purchases.length})
          </Text>

          <View style={{ gap: 10 }}>
            {purchases.map((po) => {
              const dueRupees = Math.max(0, po.totalRupees - po.paidRupees);
              const payTone =
                dueRupees === 0
                  ? 'green'
                  : po.paidRupees > 0
                  ? 'orange'
                  : 'red';
              const payLabel =
                dueRupees === 0
                  ? t('Paid', 'चुकाया')
                  : po.paidRupees > 0
                  ? t('Partially Paid', 'आंशिक भुगतान')
                  : t('Unpaid', 'बकाया');

              return (
                <View
                  key={po.id}
                  style={[
                    styles.poRow,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.poTop}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.itemBold, { color: palette.text }]}>
                        {po.purchaseNo} • {po.supplierName}
                      </Text>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {po.productName} • Ordered: {po.orderedQty} | Received: {po.receivedQty} • {po.dateLabel}
                      </Text>
                    </View>

                    <View style={styles.rowWrap}>
                      <SaasPill
                        label={po.receiveStatus}
                        tone={getReceiveTone(po.receiveStatus)}
                        palette={palette}
                      />
                      <SaasPill label={payLabel} tone={payTone} palette={palette} />
                    </View>
                  </View>

                  <View style={styles.poBottom}>
                    <Text style={[styles.metaSmall, { color: palette.text }]}>
                      Total: <Text style={{ fontWeight: '800' }}>{formatINRRupees(po.totalRupees)}</Text> • Paid:{' '}
                      <Text style={{ color: palette.success, fontWeight: '700' }}>
                        {formatINRRupees(po.paidRupees)}
                      </Text>{' '}
                      • Due:{' '}
                      <Text
                        style={{
                          color: dueRupees > 0 ? palette.error : palette.success,
                          fontWeight: '800',
                        }}
                      >
                        {formatINRRupees(dueRupees)}
                      </Text>
                    </Text>

                    <View style={styles.rowWrap}>
                      {po.receiveStatus !== 'Received' && (
                        <SaasButton
                          title={t('Mark Received', 'प्राप्त मार्क करें')}
                          variant="secondary"
                          icon={<CheckCircle2 size={14} color={palette.success} />}
                          onPress={() => handleMarkFullyReceived(po.id)}
                          palette={palette}
                          style={{ height: 34, paddingVertical: 0, paddingHorizontal: 12 }}
                        />
                      )}
                      {dueRupees > 0 && (
                        <SaasButton
                          title={t('Settle Due', 'बकाया चुकाएं')}
                          onPress={() => handleSettleBalance(po.id)}
                          palette={palette}
                          style={{ height: 34, paddingVertical: 0, paddingHorizontal: 12 }}
                        />
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </SaasCard>
      )}

      {/* Expense & Payment-Out Two-Column Section */}
      <View style={styles.twoCol}>
        <SaasCard palette={palette} style={styles.colCard}>
          <View style={styles.titleRow}>
            <Wallet size={18} color={palette.warning} />
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('Shop Expense', 'दुकान का खर्च')}
            </Text>
          </View>

          <View style={styles.rowWrap}>
            <SaasField
              label={t('Expense Title', 'खर्च का नाम')}
              placeholder={t('e.g. Electricity, Rent', 'जैसे बिजली, किराया')}
              value={expTitle}
              onChangeText={setExpTitle}
              palette={palette}
              containerStyle={{ flex: 1.4, minWidth: 160 }}
              required
            />
            <SaasField
              label={t('Amount (₹)', 'राशि (₹)')}
              placeholder="0"
              keyboardType="numeric"
              value={expAmt}
              onChangeText={setExpAmt}
              palette={palette}
              containerStyle={{ width: 130 }}
              required
            />
          </View>

          <View style={styles.rowWrap}>
            {(['Cash', 'UPI'] as PaymentMode[]).map((m) => {
              const active = expMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setExpMode(m)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12.5,
                      fontWeight: '700',
                    }}
                  >
                    {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <SaasField
              placeholder={t('Note (optional)', 'नोट')}
              value={expNote}
              onChangeText={setExpNote}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 150 }}
            />
          </View>

          <SaasButton
            title={t('Add Expense', 'खर्च जोड़ें')}
            onPress={() => {
              const ok = recordExpense(expTitle, Number(expAmt), expMode, expNote);
              if (!ok) {
                Alert.alert(
                  t('Missing Info', 'जानकारी अधूरी है'),
                  t('Enter expense title and amount.', 'खर्च का नाम और राशि डालें।')
                );
                return;
              }
              setExpTitle('');
              setExpAmt('');
              setExpNote('');
              Alert.alert(t('Expense Recorded', 'खर्च दर्ज हो गया'));
            }}
            palette={palette}
          />
        </SaasCard>

        <SaasCard palette={palette} style={styles.colCard}>
          <View style={styles.titleRow}>
            <ArrowUpRight size={18} color={palette.error} />
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('Payment-Out', 'भुगतान बाहर')}
            </Text>
          </View>

          <View style={styles.rowWrap}>
            <SaasField
              label={t('Party / Vendor Name', 'पार्टी का नाम')}
              placeholder={t('Enter name', 'नाम लिखें')}
              value={payParty}
              onChangeText={setPayParty}
              palette={palette}
              containerStyle={{ flex: 1.4, minWidth: 160 }}
              required
            />
            <SaasField
              label={t('Amount (₹)', 'राशि (₹)')}
              placeholder="0"
              keyboardType="numeric"
              value={payAmt}
              onChangeText={setPayAmt}
              palette={palette}
              containerStyle={{ width: 130 }}
              required
            />
          </View>

          <View style={styles.rowWrap}>
            {(['UPI', 'Cash'] as PaymentMode[]).map((m) => {
              const active = payMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setPayMode(m)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12.5,
                      fontWeight: '700',
                    }}
                  >
                    {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <SaasField
              placeholder={t('Note (optional)', 'नोट')}
              value={payNote}
              onChangeText={setPayNote}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 150 }}
            />
          </View>

          <SaasButton
            title={t('Record Payment-Out', 'भुगतान दर्ज करें')}
            onPress={() => {
              const ok = recordPaymentOut(payParty, Number(payAmt), payMode, payNote);
              if (!ok) {
                Alert.alert(
                  t('Missing Info', 'जानकारी अधूरी है'),
                  t('Enter party name and amount.', 'पार्टी का नाम और राशि डालें।')
                );
                return;
              }
              setPayParty('');
              setPayAmt('');
              setPayNote('');
              Alert.alert(t('Payment-Out Recorded', 'भुगतान दर्ज हो गया'));
            }}
            palette={palette}
          />
        </SaasCard>
      </View>

      {/* Recent Ledger Entries */}
      <SaasCard palette={palette}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          {t('Recent Ledger Entries', 'हाल की एंट्री')} ({transactions.length})
        </Text>

        {transactions.length === 0 ? (
          <Text style={[styles.metaSmall, { color: palette.muted }]}>
            {t('No ledger entries yet.', 'अभी कोई एंट्री नहीं है।')}
          </Text>
        ) : (
          <View style={{ gap: 10 }}>
            {transactions.slice(0, 6).map((tx) => {
              const tone =
                tx.type === 'expense'
                  ? 'orange'
                  : tx.type === 'payment_out'
                  ? 'red'
                  : 'blue';

              return (
                <View
                  key={tx.id}
                  style={[
                    styles.txRow,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.poTop}>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.itemBold, { color: palette.text }]}>
                        {tx.productName}
                      </Text>
                      <Text style={[styles.metaSmall, { color: palette.muted }]}>
                        {tx.dateLabel}
                        {tx.paymentMode ? ` • ${tx.paymentMode}` : ''}
                        {tx.note ? ` • ${tx.note}` : ''}
                      </Text>
                    </View>

                    <View style={styles.rowWrap}>
                      <SaasPill
                        label={tx.type.replace('_', ' ').toUpperCase()}
                        tone={tone}
                        palette={palette}
                      />
                      <Text style={[styles.txAmt, { color: palette.text }]}>
                        {formatINRPaise(tx.totalPaise)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SaasCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    minWidth: 190,
    padding: 16,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  subTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  subBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  fieldHint: {
    fontSize: 12,
    fontWeight: '600',
  },
  horizontalGap: {
    gap: 8,
    paddingVertical: 2,
  },
  choicePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'flex-end',
  },
  modeBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  poRow: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  poTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 8,
  },
  poBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemBold: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  metaSmall: {
    fontSize: 12,
  },
  twoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    alignItems: 'flex-start',
  },
  colCard: {
    flex: 1,
    minWidth: 380,
  },
  txRow: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  txAmt: {
    fontSize: 14,
    fontWeight: '800',
  },
});