import React, { useMemo, useState } from 'react';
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
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Phone,
  Plus,
  Wrench,
  X,
} from 'lucide-react-native';
import { useRepair } from '../../../context/RepairContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  onBack: () => void;
}

type RepairStatusFilter = 'all' | 'pending' | 'in_progress' | 'ready' | 'completed';

export const RepairsModuleScreen: React.FC<Props> = ({ tokens, onBack }) => {
  const { t } = useLanguage();
  const repairCtx = useRepair() as any;

  const repairRequests: any[] = Array.isArray(repairCtx?.repairRequests)
    ? repairCtx.repairRequests
    : [];
  const updateStatus = repairCtx?.updateRequestStatus;
  const submitRequest = repairCtx?.submitRepairRequest;

  const [tab, setTab] = useState<RepairStatusFilter>('all');
  const [selectedRepair, setSelectedRepair] = useState<any | null>(null);

  const [addModal, setAddModal] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [deviceType, setDeviceType] = useState('Fan / Cooler');
  const [brand, setBrand] = useState('');
  const [problemDesc, setProblemDesc] = useState('');

  const filtered = useMemo(() => {
    return repairRequests.filter((r) => {
      const s = String(r.status || '').toLowerCase();
      if (tab === 'pending' && s !== 'pending') return false;
      if (tab === 'in_progress' && !s.includes('progress') && !s.includes('inspection')) return false;
      if (tab === 'ready' && !s.includes('ready')) return false;
      if (tab === 'completed' && !s.includes('completed')) return false;
      return true;
    });
  }, [repairRequests, tab]);

  const handleUpdateStatus = (id: string, nextStatus: string) => {
    if (typeof updateStatus === 'function') {
      updateStatus(id, nextStatus);
      setSelectedRepair((prev: any) => (prev && prev.id === id ? { ...prev, status: nextStatus } : prev));
    }
  };

  const handleCreateWalkIn = () => {
    if (!custName.trim() || !problemDesc.trim()) {
      Alert.alert(t('Required', 'अनिवार्य'), t('Customer name and problem description are required.', 'ग्राहक का नाम और समस्या का विवरण आवश्यक है।'));
      return;
    }

    if (typeof submitRequest === 'function') {
      submitRequest({
        customerName: custName.trim(),
        customerPhone: custPhone.replace(/\D/g, '') || '9999999999',
        category: 'appliances',
        deviceType: deviceType.trim(),
        brand: brand.trim() || 'Generic',
        problemDescription: problemDesc.trim(),
      });
    }

    setAddModal(false);
    setCustName('');
    setCustPhone('');
    setBrand('');
    setProblemDesc('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (selectedRepair) setSelectedRepair(null);
            else onBack();
          }}
          style={styles.backBtn}
        >
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {selectedRepair ? `#${selectedRepair.token || 'JOB'}` : t('Repair Desk', 'रिपेयर सेंटर')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {selectedRepair
              ? selectedRepair.customerName
              : `${repairRequests.length} ${t('total service jobs', 'कुल रिपेयर जॉब')}`}
          </Text>
        </View>

        {!selectedRepair && (
          <TouchableOpacity
            onPress={() => setAddModal(true)}
            style={[styles.addBtn, { backgroundColor: tokens.accent }]}
          >
            <Plus size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>{t('Intake Job', 'नया रिपेयर')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {!selectedRepair ? (
        <>
          <View style={styles.tabsRow}>
            {(['all', 'pending', 'in_progress', 'ready', 'completed'] as RepairStatusFilter[]).map((st) => {
              const active = tab === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => setTab(st)}
                  style={[styles.tabChip, { backgroundColor: active ? tokens.accent : tokens.subtleBg }]}
                >
                  <Text style={[styles.tabText, { color: active ? '#FFFFFF' : tokens.textSecondary }]}>
                    {st === 'all'
                      ? t('All', 'सभी')
                      : st === 'pending'
                        ? t('Pending', 'लंबित')
                        : st === 'in_progress'
                          ? t('Working', 'कार्य प्रगति')
                          : st === 'ready'
                            ? t('Ready', 'तैयार')
                            : t('Done', 'पूर्ण')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id || item.token)}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <DashboardCard tokens={tokens} style={styles.rCard}>
                <TouchableOpacity activeOpacity={0.75} onPress={() => setSelectedRepair(item)}>
                  <View style={styles.rHead}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.tokenNo, { color: tokens.accent }]}>#{item.token || 'JOB'}</Text>
                      <Text style={[styles.rDevice, { color: tokens.textPrimary }]}>
                        {item.deviceType || item.brand || 'Electrical Device'}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: tokens.subtleBg }]}>
                      <Text style={[styles.statusText, { color: tokens.textPrimary }]}>
                        {String(item.status || 'Pending').toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <Text numberOfLines={2} style={[styles.rProblem, { color: tokens.textSecondary }]}>
                    {item.problemDescription || item.issue}
                  </Text>

                  <View style={styles.rFoot}>
                    <Text style={[styles.rCust, { color: tokens.textMuted }]}>
                      {item.customerName} {item.customerPhone ? `(${item.customerPhone})` : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Calendar size={11} color={tokens.textMuted} />
                      <Text style={[styles.rDate, { color: tokens.textMuted }]}>
                        {item.requestDate || 'Recent'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </DashboardCard>
            )}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
                  {t('No repair jobs found under this status.', 'इस स्थिति में कोई रिपेयर कार्य नहीं मिला।')}
                </Text>
              </View>
            }
          />
        </>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          <DashboardCard tokens={tokens} style={styles.detCard}>
            <View style={styles.detHead}>
              <View>
                <Text style={[styles.detToken, { color: tokens.accent }]}>#{selectedRepair.token}</Text>
                <Text style={[styles.detDevice, { color: tokens.textPrimary }]}>{selectedRepair.deviceType}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: tokens.subtleBg }]}>
                <Text style={[styles.statusText, { color: tokens.textPrimary }]}>
                  {String(selectedRepair.status).toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

            <View style={styles.kvBlock}>
              <Text style={[styles.kvK, { color: tokens.textMuted }]}>{t('Customer Details', 'ग्राहक विवरण')}</Text>
              <Text style={[styles.kvV, { color: tokens.textPrimary }]}>{selectedRepair.customerName}</Text>
              {Boolean(selectedRepair.customerPhone) && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${selectedRepair.customerPhone}`).catch(() => {})}
                  style={styles.callRow}
                >
                  <Phone size={13} color={tokens.accent} />
                  <Text style={[styles.callText, { color: tokens.accent }]}>{selectedRepair.customerPhone}</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.kvBlock}>
              <Text style={[styles.kvK, { color: tokens.textMuted }]}>{t('Reported Problem', 'समस्या का विवरण')}</Text>
              <Text style={[styles.problemBox, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]}>
                {selectedRepair.problemDescription || 'No description entered'}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

            <Text style={[styles.kvK, { color: tokens.textMuted, marginBottom: 2 }]}>
              {t('Update Job Status', 'स्थिति बदलें')}
            </Text>

            <View style={styles.actionsGrid}>
              <TouchableOpacity
                onPress={() => handleUpdateStatus(selectedRepair.id, 'In Progress')}
                style={[styles.transBtn, { backgroundColor: tokens.subtleBg }]}
              >
                <Wrench size={14} color={tokens.textPrimary} />
                <Text style={[styles.transText, { color: tokens.textPrimary }]}>In Progress</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleUpdateStatus(selectedRepair.id, 'Ready for Pickup')}
                style={[styles.transBtn, { backgroundColor: 'rgba(217, 119, 6, 0.15)' }]}
              >
                <Clock size={14} color="#D97706" />
                <Text style={[styles.transText, { color: '#D97706' }]}>Ready</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleUpdateStatus(selectedRepair.id, 'Completed')}
                style={[styles.transBtn, { backgroundColor: 'rgba(5, 150, 105, 0.15)' }]}
              >
                <CheckCircle2 size={14} color="#059669" />
                <Text style={[styles.transText, { color: '#059669' }]}>Completed</Text>
              </TouchableOpacity>
            </View>
          </DashboardCard>
        </ScrollView>
      )}

      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAddModal(false)}>
        <SafeAreaView style={[styles.modalRoot, { backgroundColor: tokens.canvasBg }]}>
          <View style={styles.modalHead}>
            <Text style={[styles.modalTitle, { color: tokens.textPrimary }]}>{t('Device Repair Intake', 'रिपेयर सामान जमा करें')}</Text>
            <TouchableOpacity onPress={() => setAddModal(false)} style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}>
              <X size={18} color={tokens.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <DashboardCard tokens={tokens} style={styles.formCard}>
              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Customer Name *', 'ग्राहक का नाम *')}</Text>
              <TextInput value={custName} onChangeText={setCustName} placeholder="e.g. Ramesh Singh" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Customer Phone', 'मोबाइल नंबर')}</Text>
              <TextInput value={custPhone} onChangeText={setCustPhone} keyboardType="phone-pad" maxLength={10} placeholder="10 digits" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Device Type', 'उपकरण का प्रकार')}</Text>
              <TextInput value={deviceType} onChangeText={setDeviceType} placeholder="e.g. Ceiling Fan, Induction, Mixer" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Brand', 'कंपनी / ब्रांड')}</Text>
              <TextInput value={brand} onChangeText={setBrand} placeholder="e.g. Usha, Bajaj, Orient" placeholderTextColor={tokens.textMuted} style={[styles.input, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />

              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>{t('Problem Description *', 'समस्या का विवरण *')}</Text>
              <TextInput value={problemDesc} onChangeText={setProblemDesc} multiline placeholder="Fault, burning smell, speed issue..." placeholderTextColor={tokens.textMuted} style={[styles.textArea, { backgroundColor: tokens.subtleBg, color: tokens.textPrimary }]} />
            </DashboardCard>

            <TouchableOpacity onPress={handleCreateWalkIn} style={[styles.submitBtn, { backgroundColor: tokens.accent }]}>
              <Check size={16} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>{t('Save Repair Job', 'जॉब टोकन जारी करें')}</Text>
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
  tabsRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 18, marginBottom: 8 },
  tabChip: { flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 11, fontWeight: '700' },
  listContent: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 130, gap: 10 },
  rCard: { padding: 12, gap: 6 },
  rHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tokenNo: { fontSize: 12, fontWeight: '800' },
  rDevice: { fontSize: 14, fontWeight: '700', marginTop: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10.5, fontWeight: '800' },
  rProblem: { fontSize: 12.5, lineHeight: 17 },
  rFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  rCust: { fontSize: 11 },
  rDate: { fontSize: 11 },
  emptyBox: { paddingTop: 40, alignItems: 'center' },
  emptyText: { fontSize: 13 },
  detCard: { padding: 14, gap: 10 },
  detHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  detToken: { fontSize: 13, fontWeight: '800' },
  detDevice: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  divider: { height: 1, marginVertical: 4 },
  kvBlock: { gap: 3 },
  kvK: { fontSize: 11.5, fontWeight: '600' },
  kvV: { fontSize: 14, fontWeight: '700' },
  callRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  callText: { fontSize: 12.5, fontWeight: '700' },
  problemBox: { padding: 10, borderRadius: 10, fontSize: 13, lineHeight: 18 },
  actionsGrid: { flexDirection: 'row', gap: 8, marginTop: 4 },
  transBtn: { flex: 1, height: 42, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  transText: { fontSize: 11.5, fontWeight: '700' },
  modalRoot: { flex: 1 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  modalBody: { padding: 18, gap: 12 },
  formCard: { padding: 14, gap: 10 },
  fLabel: { fontSize: 12, fontWeight: '600' },
  input: { height: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 13 },
  textArea: { minHeight: 70, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, textAlignVertical: 'top' },
  submitBtn: { height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  submitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});