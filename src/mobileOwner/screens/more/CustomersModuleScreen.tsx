import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Modal,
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
  ChevronRight,
  MessageCircle,
  Phone,
  Receipt,
  Search,
  User,
  Wallet,
  X,
} from 'lucide-react-native';
import { useInventory } from '../../../context/InventoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import type { DerivedCustomer } from './types';

interface Props {
  tokens: MobileThemeTokens;
  bills: any[];
  onBack: () => void;
}

interface CustomerWithUdhari extends DerivedCustomer {
  totalUdhariPaise: number;
}

export const CustomersModuleScreen: React.FC<Props> = ({
  tokens,
  bills,
  onBack,
}) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;

  const [search, setSearch] = useState('');
  const [selectedCust, setSelectedCust] = useState<CustomerWithUdhari | null>(
    null
  );
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [settleAmountText, setSettleAmountText] = useState('');

  const customerList = useMemo<CustomerWithUdhari[]>(() => {
    const map = new Map<string, CustomerWithUdhari>();

    for (const b of bills) {
      const rawName = String(b.customerName || '').trim();
      const rawPhone = String(b.customerPhone || '').replace(/\D/g, '');
      if (!rawName && !rawPhone) continue;

      const key = rawPhone ? `ph_${rawPhone}` : `nm_${rawName.toLowerCase()}`;
      const amount = Number(b.totalPaise || 0);
      const billDue =
        typeof b.duePaise === 'number'
          ? Math.max(0, Number(b.duePaise))
          : Math.max(0, amount - Number(b.paidPaise ?? amount));
      const timeMs = Number(b.purchasedAtMs || Date.now());
      const dateLabel = b.purchasedDateLabel || 'Recent';

      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name: rawName || 'Walk-in Customer',
          phone: rawPhone,
          totalSpentPaise: amount,
          totalUdhariPaise: billDue,
          billCount: 1,
          firstPurchasedAtMs: timeMs,
          lastPurchasedAtMs: timeMs,
          lastDateLabel: dateLabel,
        });
      } else {
        const cur = map.get(key)!;
        cur.totalSpentPaise += amount;
        cur.totalUdhariPaise += billDue;
        cur.billCount += 1;
        if (timeMs > cur.lastPurchasedAtMs) {
          cur.lastPurchasedAtMs = timeMs;
          cur.lastDateLabel = dateLabel;
        }
        if (timeMs < cur.firstPurchasedAtMs) {
          cur.firstPurchasedAtMs = timeMs;
        }
      }
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.totalUdhariPaise - a.totalUdhariPaise ||
        b.totalSpentPaise - a.totalSpentPaise
    );
  }, [bills]);

  const activeSelectedCust = useMemo(() => {
    if (!selectedCust) return null;
    return (
      customerList.find((c) => c.id === selectedCust.id) || selectedCust
    );
  }, [customerList, selectedCust]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customerList;
    return customerList.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [customerList, search]);

  const customerBills = useMemo(() => {
    if (!activeSelectedCust) return [];
    return bills.filter((b) => {
      const bPhone = String(b.customerPhone || '').replace(/\D/g, '');
      const bName = String(b.customerName || '').trim().toLowerCase();
      if (activeSelectedCust.phone && bPhone === activeSelectedCust.phone) {
        return true;
      }
      if (
        activeSelectedCust.name &&
        bName === activeSelectedCust.name.toLowerCase()
      ) {
        return true;
      }
      return false;
    });
  }, [bills, activeSelectedCust]);

  const openDialer = (phone: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  const openWhatsApp = (phone: string) => {
    if (!phone) return;
    const clean = phone.length === 10 ? `91${phone}` : phone;
    Linking.openURL(`https://wa.me/${clean}`).catch(() => {});
  };

  const handleSettleUdhari = () => {
    if (!activeSelectedCust || typeof invCtx?.setBills !== 'function') return;
    const rs = parseFloat(settleAmountText || '0');
    if (Number.isNaN(rs) || rs <= 0) {
      Alert.alert(
        t('Invalid Amount', 'अमान्य राशि'),
        t('Enter a valid amount to record.', 'सही जमा राशि दर्ज करें।')
      );
      return;
    }

    let remainingToApplyPaise = Math.min(
      activeSelectedCust.totalUdhariPaise,
      Math.round(rs * 100)
    );

    invCtx.setBills((prev: any[]) => {
      if (!Array.isArray(prev)) return prev;
      return prev.map((b) => {
        if (remainingToApplyPaise <= 0) return b;
        const bPhone = String(b.customerPhone || '').replace(/\D/g, '');
        const bName = String(b.customerName || '').trim().toLowerCase();
        const matchesCustomer =
          (activeSelectedCust.phone && bPhone === activeSelectedCust.phone) ||
          (activeSelectedCust.name &&
            bName === activeSelectedCust.name.toLowerCase());
        if (!matchesCustomer) return b;

        const total = Number(b.totalPaise || 0);
        const curDue =
          typeof b.duePaise === 'number'
            ? Math.max(0, Number(b.duePaise))
            : Math.max(0, total - Number(b.paidPaise ?? total));
        if (curDue <= 0) return b;

        const applied = Math.min(curDue, remainingToApplyPaise);
        remainingToApplyPaise -= applied;
        const nextDue = curDue - applied;
        const nextPaid = Math.min(total, total - nextDue);

        return {
          ...b,
          paidPaise: nextPaid,
          duePaise: nextDue,
          paymentStatus:
            nextDue === 0
              ? 'Paid'
              : nextPaid > 0
                ? 'Partial Udhari'
                : 'Full Udhari',
        };
      });
    });

    setSettleAmountText('');
    setSettleModalOpen(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (activeSelectedCust) setSelectedCust(null);
            else onBack();
          }}
          style={styles.backBtn}
        >
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {activeSelectedCust
              ? activeSelectedCust.name
              : t('Customer Directory', 'ग्राहक खाता व उधारी')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {activeSelectedCust
              ? `${customerBills.length} ${t('Invoices', 'बिल')}`
              : `${customerList.length} ${t('Active Customers', 'कुल ग्राहक')}`}
          </Text>
        </View>
      </View>

      {!activeSelectedCust ? (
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
                placeholder={t(
                  'Search customer name, phone...',
                  'नाम या मोबाइल से खोजें...'
                )}
                placeholderTextColor={tokens.textMuted}
                style={[styles.searchInput, { color: tokens.textPrimary }]}
              />
              {Boolean(search) && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <X size={15} color={tokens.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <DashboardCard tokens={tokens} style={styles.custCard}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setSelectedCust(item)}
                  style={styles.cardTouch}
                >
                  <View
                    style={[styles.avatar, { backgroundColor: tokens.subtleBg }]}
                  >
                    <User size={18} color={tokens.accent} />
                  </View>

                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.custName, { color: tokens.textPrimary }]}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[styles.custPhone, { color: tokens.textMuted }]}
                    >
                      {item.phone
                        ? item.phone
                        : t('No mobile registered', 'मोबाइल नंबर नहीं')}
                    </Text>
                    <View style={styles.bottomRow}>
                      <Text
                        style={[styles.spentText, { color: tokens.accent }]}
                      >
                        {formatRupees(item.totalSpentPaise, true)}
                      </Text>
                      {item.totalUdhariPaise > 0 && (
                        <Text style={styles.udhariBadgeText}>
                          • {t('Udhari', 'उधारी')}:{' '}
                          {formatRupees(item.totalUdhariPaise, true)}
                        </Text>
                      )}
                      <Text
                        style={[
                          styles.billCountBadge,
                          { color: tokens.textMuted },
                        ]}
                      >
                        • {item.billCount} {t('bills', 'बिल')}
                      </Text>
                    </View>
                  </View>

                  <ChevronRight size={16} color={tokens.textMuted} />
                </TouchableOpacity>

                {Boolean(item.phone) && (
                  <View style={styles.quickActions}>
                    <TouchableOpacity
                      onPress={() => openDialer(item.phone)}
                      style={[
                        styles.actionChip,
                        { backgroundColor: tokens.subtleBg },
                      ]}
                    >
                      <Phone size={12} color={tokens.textPrimary} />
                      <Text
                        style={[
                          styles.actionLabel,
                          { color: tokens.textPrimary },
                        ]}
                      >
                        {t('Call', 'कॉल')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => openWhatsApp(item.phone)}
                      style={[
                        styles.actionChip,
                        { backgroundColor: 'rgba(5, 150, 105, 0.1)' },
                      ]}
                    >
                      <MessageCircle size={12} color="#059669" />
                      <Text
                        style={[styles.actionLabel, { color: '#059669' }]}
                      >
                        WhatsApp
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </DashboardCard>
            )}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
                  {t(
                    'No customers found from recent sales.',
                    'हालिया बिक्री में कोई ग्राहक दर्ज नहीं मिला।'
                  )}
                </Text>
              </View>
            }
          />
        </>
      ) : (
        <FlatList
          data={customerBills}
          keyExtractor={(b, idx) => b.id || String(idx)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <DashboardCard tokens={tokens} style={styles.profileCard}>
              <View style={styles.topProfileRow}>
                <View
                  style={[
                    styles.largeAvatar,
                    { backgroundColor: tokens.subtleBg },
                  ]}
                >
                  <User size={26} color={tokens.accent} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text
                    style={[styles.profileName, { color: tokens.textPrimary }]}
                  >
                    {activeSelectedCust.name}
                  </Text>
                  <Text
                    style={[styles.profilePhone, { color: tokens.textMuted }]}
                  >
                    {activeSelectedCust.phone ||
                      t('No mobile number', 'नंबर दर्ज नहीं')}
                  </Text>
                  <Text
                    style={[styles.profileSpent, { color: tokens.accent }]}
                  >
                    {t('Total Spent', 'कुल खरीद')}:{' '}
                    {formatRupees(activeSelectedCust.totalSpentPaise, true)}
                  </Text>
                  <Text
                    style={[
                      styles.profileUdhari,
                      {
                        color:
                          activeSelectedCust.totalUdhariPaise > 0
                            ? '#DC2626'
                            : '#059669',
                      },
                    ]}
                  >
                    {t('Udhari', 'उधारी')}:{' '}
                    {formatRupees(activeSelectedCust.totalUdhariPaise, true)}
                  </Text>
                </View>
              </View>

              {activeSelectedCust.totalUdhariPaise > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSettleAmountText(
                      String(
                        Math.round(activeSelectedCust.totalUdhariPaise / 100)
                      )
                    );
                    setSettleModalOpen(true);
                  }}
                  style={[styles.settleBtn, { backgroundColor: '#059669' }]}
                >
                  <Wallet size={14} color="#FFFFFF" />
                  <Text style={styles.profileBtnText}>
                    {t('Receive Udhari Payment', 'उधारी जमा करें')}
                  </Text>
                </TouchableOpacity>
              )}

              {Boolean(activeSelectedCust.phone) && (
                <View style={styles.profileActions}>
                  <TouchableOpacity
                    onPress={() => openDialer(activeSelectedCust.phone)}
                    style={[
                      styles.profileBtn,
                      { backgroundColor: tokens.accent },
                    ]}
                  >
                    <Phone size={14} color="#FFFFFF" />
                    <Text style={styles.profileBtnText}>
                      {t('Direct Call', 'कॉल करें')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => openWhatsApp(activeSelectedCust.phone)}
                    style={[
                      styles.profileBtn,
                      { backgroundColor: '#059669' },
                    ]}
                  >
                    <MessageCircle size={14} color="#FFFFFF" />
                    <Text style={styles.profileBtnText}>WhatsApp</Text>
                  </TouchableOpacity>
                </View>
              )}

              <View
                style={[
                  styles.divider,
                  { backgroundColor: tokens.cardBorder },
                ]}
              />
              <View style={styles.kvLine}>
                <Text style={[styles.k, { color: tokens.textMuted }]}>
                  {t('Total Invoices', 'कुल बिल')}:
                </Text>
                <Text style={[styles.v, { color: tokens.textPrimary }]}>
                  {activeSelectedCust.billCount}
                </Text>
              </View>
              <View style={styles.kvLine}>
                <Text style={[styles.k, { color: tokens.textMuted }]}>
                  {t('Last Purchase', 'अंतिम खरीद')}:
                </Text>
                <Text style={[styles.v, { color: tokens.textPrimary }]}>
                  {activeSelectedCust.lastDateLabel}
                </Text>
              </View>
            </DashboardCard>
          }
          renderItem={({ item: b }) => {
            const total = Number(b.totalPaise || 0);
            const due =
              typeof b.duePaise === 'number'
                ? Math.max(0, Number(b.duePaise))
                : Math.max(0, total - Number(b.paidPaise ?? total));
            return (
              <DashboardCard tokens={tokens} style={styles.billHistoryCard}>
                <View style={styles.billHead}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Receipt size={14} color={tokens.accent} />
                    <Text style={[styles.billNo, { color: tokens.accent }]}>
                      {b.billNo}
                    </Text>
                  </View>
                  <Text style={[styles.billAmt, { color: tokens.textPrimary }]}>
                    {formatRupees(total, true)}
                  </Text>
                </View>

                <Text
                  numberOfLines={1}
                  style={[styles.prodLine, { color: tokens.textPrimary }]}
                >
                  {b.productName} ({b.qty}x)
                </Text>

                {due > 0 && (
                  <Text style={styles.billDueText}>
                    {t('Udhari', 'उधारी')}: {formatRupees(due, true)}
                  </Text>
                )}

                <View style={styles.billFoot}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Calendar size={12} color={tokens.textMuted} />
                    <Text style={[styles.billDate, { color: tokens.textMuted }]}>
                      {b.purchasedDateLabel || 'Recent'}
                    </Text>
                  </View>
                  <Text style={[styles.billMode, { color: tokens.textSecondary }]}>
                    {b.paymentMode || 'Cash'}
                  </Text>
                </View>
              </DashboardCard>
            );
          }}
        />
      )}

      <Modal
        visible={settleModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSettleModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <DashboardCard tokens={tokens} style={styles.modalCard}>
            <Text style={[styles.modalTitle, { color: tokens.textPrimary }]}>
              {t('Receive Udhari', 'उधारी जमा करें')}
            </Text>
            <Text style={[styles.modalSub, { color: tokens.textMuted }]}>
              {t('Current Udhari', 'मौजूदा उधारी')}:{' '}
              {formatRupees(activeSelectedCust?.totalUdhariPaise || 0, true)}
            </Text>

            <TextInput
              value={settleAmountText}
              onChangeText={(txt) =>
                setSettleAmountText(txt.replace(/[^0-9.]/g, ''))
              }
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={tokens.textMuted}
              style={[
                styles.modalInput,
                {
                  backgroundColor: tokens.subtleBg,
                  color: tokens.textPrimary,
                  borderColor: tokens.cardBorder,
                  borderWidth: tokens.hairlineWidth,
                },
              ]}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setSettleModalOpen(false)}
                style={[
                  styles.modalBtn,
                  { backgroundColor: tokens.subtleBg },
                ]}
              >
                <Text
                  style={{
                    color: tokens.textPrimary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSettleUdhari}
                style={[styles.modalBtn, { backgroundColor: '#059669' }]}
              >
                <Check size={15} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontWeight: '800',
                    fontSize: 13,
                  }}
                >
                  {t('Save', 'जमा करें')}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  searchWrap: { paddingHorizontal: 18, marginBottom: 8 },
  searchBox: {
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13 },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 130,
    gap: 10,
  },
  custCard: { padding: 12, gap: 8 },
  cardTouch: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  custName: { fontSize: 14, fontWeight: '700' },
  custPhone: { fontSize: 11.5 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  spentText: { fontSize: 13, fontWeight: '800' },
  udhariBadgeText: { fontSize: 11.5, fontWeight: '800', color: '#DC2626' },
  billCountBadge: { fontSize: 11 },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150,150,150,0.08)',
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  actionLabel: { fontSize: 11, fontWeight: '700' },
  emptyBox: { paddingTop: 40, alignItems: 'center' },
  emptyText: { fontSize: 13 },
  profileCard: { padding: 14, gap: 10, marginBottom: 6 },
  topProfileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  largeAvatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: { fontSize: 16, fontWeight: '800' },
  profilePhone: { fontSize: 12 },
  profileSpent: { fontSize: 13.5, fontWeight: '800' },
  profileUdhari: { fontSize: 13.5, fontWeight: '800' },
  settleBtn: {
    height: 40,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  profileActions: { flexDirection: 'row', gap: 10, marginTop: 2 },
  profileBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  profileBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  divider: { height: 1, marginVertical: 2 },
  kvLine: { flexDirection: 'row', justifyContent: 'space-between' },
  k: { fontSize: 12 },
  v: { fontSize: 12.5, fontWeight: '700' },
  billHistoryCard: { padding: 12, gap: 4 },
  billHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billNo: { fontSize: 13, fontWeight: '800' },
  billAmt: { fontSize: 14, fontWeight: '800' },
  prodLine: { fontSize: 13, fontWeight: '600' },
  billDueText: { fontSize: 11.5, fontWeight: '800', color: '#DC2626' },
  billFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  billDate: { fontSize: 11 },
  billMode: { fontSize: 11, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  modalCard: { padding: 16, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  modalSub: { fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  modalInput: {
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '700',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
});