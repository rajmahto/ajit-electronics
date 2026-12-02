import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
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
  Check,
  CreditCard,
  MapPin,
  Phone,
  Plus,
  Search,
  Truck,
  X,
} from 'lucide-react-native';
import { useInventory } from '../../../context/InventoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import type { SupplierRecord } from './types';

interface Props {
  tokens: MobileThemeTokens;
  onBack: () => void;
}

const INITIAL_SUPPLIERS: SupplierRecord[] = [
  {
    id: 'sup-1',
    name: 'Rajesh Agrawal',
    businessName: 'Havells Eastern Depot',
    phone: '9835102938',
    address: 'City Centre, Sector 4, Bokaro',
    outstandingPaise: 4200000,
    totalPurchasedPaise: 18500000,
    totalPaidPaise: 14300000,
  },
  {
    id: 'sup-2',
    name: 'Manoj Kumar',
    businessName: 'Anchor Wires & Switches Agency',
    phone: '9431182736',
    address: 'Station Road, Dhanbad',
    outstandingPaise: 1540000,
    totalPurchasedPaise: 9600000,
    totalPaidPaise: 8060000,
  },
];

export const SuppliersModuleScreen: React.FC<Props> = ({ tokens, onBack }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;
  const recordPaymentOut = invCtx?.recordPaymentOut;

  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(INITIAL_SUPPLIERS);
  const [search, setSearch] = useState('');
  const [selectedSup, setSelectedSup] = useState<SupplierRecord | null>(null);

  const [addModal, setAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBiz, setNewBiz] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');

  const [payModal, setPayModal] = useState(false);
  const [payAmountText, setPayAmountText] = useState('');
  const [payMode, setPayMode] = useState<'Cash' | 'UPI'>('UPI');

  const filtered = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.businessName.toLowerCase().includes(search.toLowerCase()) ||
      s.phone.includes(search)
  );

  const handleAddSupplier = () => {
    if (!newName.trim() || !newBiz.trim()) {
      Alert.alert(t('Required', 'अनिवार्य'), t('Enter vendor contact and business name.', 'कृपया सप्लायर और फर्म का नाम दर्ज करें।'));
      return;
    }
    const created: SupplierRecord = {
      id: `sup-${Date.now()}`,
      name: newName.trim(),
      businessName: newBiz.trim(),
      phone: newPhone.replace(/\D/g, ''),
      address: newAddress.trim(),
      outstandingPaise: 0,
      totalPurchasedPaise: 0,
      totalPaidPaise: 0,
    };
    setSuppliers((prev) => [created, ...prev]);
    setAddModal(false);
    setNewName('');
    setNewBiz('');
    setNewPhone('');
    setNewAddress('');
  };

  const handleRecordPayment = () => {
    if (!selectedSup) return;
    const amountRs = parseFloat(payAmountText);
    if (Number.isNaN(amountRs) || amountRs <= 0) {
      Alert.alert(t('Invalid Amount', 'अमान्य राशि'), t('Enter a valid amount to pay.', 'सही भुगतान राशि दर्ज करें।'));
      return;
    }

    const payPaise = Math.round(amountRs * 100);
    if (typeof recordPaymentOut === 'function') {
      recordPaymentOut(selectedSup.businessName, amountRs, payMode, `Paid to ${selectedSup.name}`);
    }

    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === selectedSup.id
          ? {
              ...s,
              totalPaidPaise: s.totalPaidPaise + payPaise,
              outstandingPaise: Math.max(0, s.outstandingPaise - payPaise),
            }
          : s
      )
    );

    setSelectedSup((prev) =>
      prev
        ? {
            ...prev,
            totalPaidPaise: prev.totalPaidPaise + payPaise,
            outstandingPaise: Math.max(0, prev.outstandingPaise - payPaise),
          }
        : null
    );

    setPayModal(false);
    setPayAmountText('');
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (selectedSup) setSelectedSup(null);
            else onBack();
          }}
          style={styles.backBtn}
        >
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {selectedSup ? selectedSup.businessName : t('Supplier Directory', 'सप्लायर खाता')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {selectedSup ? selectedSup.name : `${suppliers.length} ${t('vendors', 'सप्लायर')}`}
          </Text>
        </View>

        {!selectedSup && (
          <TouchableOpacity
            onPress={() => setAddModal(true)}
            style={[styles.addBtn, { backgroundColor: tokens.accent }]}
          >
            <Plus size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>{t('Add Vendor', 'नया सप्लायर')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {!selectedSup ? (
        <>
          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: tokens.cardBg,
                  borderColor: tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            >
              <Search size={16} color={tokens.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t('Search supplier or business...', 'सप्लायर या फर्म खोजें...')}
                placeholderTextColor={tokens.textMuted}
                style={[styles.searchInput, { color: tokens.textPrimary }]}
              />
            </View>
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(s) => s.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <DashboardCard tokens={tokens} style={styles.sCard}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setSelectedSup(item)}
                  style={styles.cardTouch}
                >
                  <View style={[styles.avatar, { backgroundColor: tokens.subtleBg }]}>
                    <Truck size={18} color={tokens.accent} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={1} style={[styles.bizName, { color: tokens.textPrimary }]}>
                      {item.businessName}
                    </Text>
                    <Text style={[styles.supContact, { color: tokens.textMuted }]}>
                      {item.name} • {item.phone || 'No phone'}
                    </Text>
                    <View style={styles.balanceLine}>
                      <Text style={[styles.balLabel, { color: tokens.textSecondary }]}>
                        {t('Outstanding', 'बकाया')}:{' '}
                        <Text style={{ color: item.outstandingPaise > 0 ? '#DC2626' : '#059669', fontWeight: '800' }}>
                          {formatRupees(item.outstandingPaise, true)}
                        </Text>
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </DashboardCard>
            )}
          />
        </>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          <DashboardCard tokens={tokens} style={styles.profileCard}>
            <Text style={[styles.detBiz, { color: tokens.textPrimary }]}>{selectedSup.businessName}</Text>
            <Text style={[styles.detName, { color: tokens.textMuted }]}>{selectedSup.name}</Text>

            {Boolean(selectedSup.phone) && (
              <TouchableOpacity
                onPress={() => Linking.openURL(`tel:${selectedSup.phone}`).catch(() => {})}
                style={styles.phoneLink}
              >
                <Phone size={13} color={tokens.accent} />
                <Text style={[styles.phoneLinkText, { color: tokens.accent }]}>{selectedSup.phone}</Text>
              </TouchableOpacity>
            )}

            {Boolean(selectedSup.address) && (
              <View style={styles.phoneLink}>
                <MapPin size={13} color={tokens.textMuted} />
                <Text style={[styles.phoneLinkText, { color: tokens.textMuted }]}>{selectedSup.address}</Text>
              </View>
            )}

            <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

            <View style={styles.moneyRow}>
              <View>
                <Text style={[styles.mKey, { color: tokens.textMuted }]}>{t('Total Inward', 'कुल खरीद')}</Text>
                <Text style={[styles.mVal, { color: tokens.textPrimary }]}>
                  {formatRupees(selectedSup.totalPurchasedPaise, true)}
                </Text>
              </View>
              <View>
                <Text style={[styles.mKey, { color: tokens.textMuted }]}>{t('Total Paid', 'कुल दिया')}</Text>
                <Text style={[styles.mVal, { color: '#059669' }]}>
                  {formatRupees(selectedSup.totalPaidPaise, true)}
                </Text>
              </View>
              <View>
                <Text style={[styles.mKey, { color: tokens.textMuted }]}>{t('Outstanding', 'बकाया')}</Text>
                <Text style={[styles.mVal, { color: '#DC2626' }]}>
                  {formatRupees(selectedSup.outstandingPaise, true)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setPayModal(true)}
              style={[styles.payBtn, { backgroundColor: tokens.accent }]}
            >
              <CreditCard size={15} color="#FFFFFF" />
              <Text style={styles.payBtnText}>{t('Record Supplier Payment', 'सप्लायर भुगतान दर्ज करें')}</Text>
            </TouchableOpacity>
          </DashboardCard>
        </ScrollView>
      )}

      {/* Add Supplier Modal */}
      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAddModal(false)}>
        <SafeAreaView style={[styles.modalRoot, { backgroundColor: tokens.canvasBg }]}>
          <View style={styles.modalHead}>
            <Text style={[styles.modalTitle, { color: tokens.textPrimary }]}>{t('Add New Vendor', 'नया सप्लायर')}</Text>
            <TouchableOpacity onPress={() => setAddModal(false)} style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}>
              <X size={18} color={tokens.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <DashboardCard tokens={tokens} style={styles.formCard}>
              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Business / Firm Name *', 'फर्म का नाम *')}</Text>
              <TextInput value={newBiz} onChangeText={setNewBiz} placeholder="e.g. Polycab Depot" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Contact Person *', 'संपर्क व्यक्ति *')}</Text>
              <TextInput value={newName} onChangeText={setNewName} placeholder="e.g. Sanjay Verma" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Mobile Number', 'मोबाइल नंबर')}</Text>
              <TextInput value={newPhone} onChangeText={setNewPhone} keyboardType="phone-pad" maxLength={10} placeholder="10 digits" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Address / City', 'पता व शहर')}</Text>
              <TextInput value={newAddress} onChangeText={setNewAddress} placeholder="e.g. Bokaro Steel City" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />
            </DashboardCard>

            <TouchableOpacity onPress={handleAddSupplier} style={[styles.payBtn, { backgroundColor: tokens.accent }]}>
              <Check size={16} color="#FFFFFF" />
              <Text style={styles.payBtnText}>{t('Save Supplier', 'सप्लायर जोड़ें')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Record Payment Out Modal */}
      <Modal visible={payModal} transparent animationType="fade" onRequestClose={() => setPayModal(false)}>
        <View style={styles.backdrop}>
          <DashboardCard tokens={tokens} style={styles.dialogCard}>
            <Text style={[styles.dialogTitle, { color: tokens.textPrimary }]}>{t('Record Supplier Payment', 'सप्लायर भुगतान')}</Text>
            <Text style={[styles.dialogSub, { color: tokens.textMuted }]}>{selectedSup?.businessName}</Text>

            <TextInput
              value={payAmountText}
              onChangeText={(t) => setPayAmountText(t.replace(/[^0-9.]/g, ''))}
              placeholder="Amount (₹)"
              placeholderTextColor={tokens.textMuted}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary, marginTop: 8 }]}
            />

            <View style={styles.row2}>
              {(['UPI', 'Cash'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setPayMode(m)}
                  style={[styles.modeChoice, { backgroundColor: payMode === m ? tokens.accent : tokens.subtleBg }]}
                >
                  <Text style={[styles.modeChoiceText, { color: payMode === m ? '#FFFFFF' : tokens.textPrimary }]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setPayModal(false)} style={[styles.dialogBtn, { backgroundColor: tokens.subtleBg }]}>
                <Text style={{ color: tokens.textPrimary, fontWeight: '700' }}>{t('Cancel', 'रद्द करें')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleRecordPayment} style={[styles.dialogBtn, { backgroundColor: tokens.accent }]}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{t('Confirm Pay', 'भुगतान पक्का करें')}</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 38, borderRadius: 12 },
  addBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  searchWrap: { paddingHorizontal: 18, marginBottom: 8 },
  searchBox: { height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  searchInput: { flex: 1, fontSize: 13 },
  listContent: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 130, gap: 10 },
  sCard: { padding: 12 },
  cardTouch: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bizName: { fontSize: 14, fontWeight: '700' },
  supContact: { fontSize: 11.5 },
  balanceLine: { marginTop: 3 },
  balLabel: { fontSize: 12 },
  profileCard: { padding: 14, gap: 8 },
  detBiz: { fontSize: 18, fontWeight: '800' },
  detName: { fontSize: 13 },
  phoneLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  phoneLinkText: { fontSize: 12.5, fontWeight: '600' },
  divider: { height: 1, marginVertical: 6 },
  moneyRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  mKey: { fontSize: 11.5 },
  mVal: { fontSize: 14.5, fontWeight: '800', marginTop: 2 },
  payBtn: { height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8 },
  payBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  modalRoot: { flex: 1 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  modalBody: { padding: 18, gap: 12 },
  formCard: { padding: 14, gap: 10 },
  fLabel: { fontSize: 12, fontWeight: '600' },
  input: { height: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 13 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 22 },
  dialogCard: { padding: 16, gap: 10 },
  dialogTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  dialogSub: { fontSize: 12, textAlign: 'center' },
  row2: { flexDirection: 'row', gap: 10 },
  modeChoice: { flex: 1, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modeChoiceText: { fontSize: 13, fontWeight: '700' },
  dialogActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  dialogBtn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});