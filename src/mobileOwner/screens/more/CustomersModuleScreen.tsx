import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  MessageCircle,
  Phone,
  Receipt,
  Search,
  User,
  X,
} from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import type { DerivedCustomer } from './types';

interface Props {
  tokens: MobileThemeTokens;
  bills: any[];
  onBack: () => void;
}

export const CustomersModuleScreen: React.FC<Props> = ({
  tokens,
  bills,
  onBack,
}) => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedCust, setSelectedCust] = useState<DerivedCustomer | null>(null);

  const customerList = useMemo<DerivedCustomer[]>(() => {
    const map = new Map<string, DerivedCustomer>();

    for (const b of bills) {
      const rawName = String(b.customerName || '').trim();
      const rawPhone = String(b.customerPhone || '').replace(/\D/g, '');
      if (!rawName && !rawPhone) continue;

      const key = rawPhone ? `ph_${rawPhone}` : `nm_${rawName.toLowerCase()}`;
      const amount = Number(b.totalPaise || 0);
      const timeMs = Number(b.purchasedAtMs || Date.now());
      const dateLabel = b.purchasedDateLabel || 'Recent';

      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name: rawName || 'Walk-in Customer',
          phone: rawPhone,
          totalSpentPaise: amount,
          billCount: 1,
          firstPurchasedAtMs: timeMs,
          lastPurchasedAtMs: timeMs,
          lastDateLabel: dateLabel,
        });
      } else {
        const cur = map.get(key)!;
        cur.totalSpentPaise += amount;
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
      (a, b) => b.totalSpentPaise - a.totalSpentPaise
    );
  }, [bills]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customerList;
    return customerList.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [customerList, search]);

  const customerBills = useMemo(() => {
    if (!selectedCust) return [];
    return bills.filter((b) => {
      const bPhone = String(b.customerPhone || '').replace(/\D/g, '');
      const bName = String(b.customerName || '').trim().toLowerCase();
      if (selectedCust.phone && bPhone === selectedCust.phone) return true;
      if (selectedCust.name && bName === selectedCust.name.toLowerCase()) return true;
      return false;
    });
  }, [bills, selectedCust]);

  const openDialer = (phone: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  const openWhatsApp = (phone: string) => {
    if (!phone) return;
    const clean = phone.length === 10 ? `91${phone}` : phone;
    Linking.openURL(`https://wa.me/${clean}`).catch(() => {});
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (selectedCust) setSelectedCust(null);
            else onBack();
          }}
          style={styles.backBtn}
        >
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {selectedCust ? selectedCust.name : t('Customer Directory', 'ग्राहक खाता')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {selectedCust
              ? `${customerBills.length} ${t('Invoices', 'बिल')}`
              : `${customerList.length} ${t('Active Customers', 'कुल ग्राहक')}`}
          </Text>
        </View>
      </View>

      {!selectedCust ? (
        <>
          {/* Search Box */}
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
                placeholder={t('Search customer name, phone...', 'नाम या मोबाइल से खोजें...')}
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

          {/* Customer Cards List */}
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
                  <View style={[styles.avatar, { backgroundColor: tokens.subtleBg }]}>
                    <User size={18} color={tokens.accent} />
                  </View>

                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={1} style={[styles.custName, { color: tokens.textPrimary }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.custPhone, { color: tokens.textMuted }]}>
                      {item.phone ? item.phone : t('No mobile registered', 'मोबाइल नंबर नहीं')}
                    </Text>
                    <View style={styles.bottomRow}>
                      <Text style={[styles.spentText, { color: tokens.accent }]}>
                        {formatRupees(item.totalSpentPaise, true)}
                      </Text>
                      <Text style={[styles.billCountBadge, { color: tokens.textMuted }]}>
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
                      style={[styles.actionChip, { backgroundColor: tokens.subtleBg }]}
                    >
                      <Phone size={12} color={tokens.textPrimary} />
                      <Text style={[styles.actionLabel, { color: tokens.textPrimary }]}>
                        {t('Call', 'कॉल')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => openWhatsApp(item.phone)}
                      style={[styles.actionChip, { backgroundColor: 'rgba(5, 150, 105, 0.1)' }]}>
                      <MessageCircle size={12} color="#059669" />
                      <Text style={[styles.actionLabel, { color: '#059669' }]}>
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
                  {t('No customers found from recent sales.', 'हालिया बिक्री में कोई ग्राहक दर्ज नहीं मिला।')}
                </Text>
              </View>
            }
          />
        </>
      ) : (
        /* Customer Profile & Bill History */
        <FlatList
          data={customerBills}
          keyExtractor={(b, idx) => b.id || String(idx)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <DashboardCard tokens={tokens} style={styles.profileCard}>
              <View style={styles.topProfileRow}>
                <View style={[styles.largeAvatar, { backgroundColor: tokens.subtleBg }]}>
                  <User size={26} color={tokens.accent} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.profileName, { color: tokens.textPrimary }]}>
                    {selectedCust.name}
                  </Text>
                  <Text style={[styles.profilePhone, { color: tokens.textMuted }]}>
                    {selectedCust.phone || t('No mobile number', 'नंबर दर्ज नहीं')}
                  </Text>
                  <Text style={[styles.profileSpent, { color: tokens.accent }]}>
                    {t('Total Spent', 'कुल खरीद')}: {formatRupees(selectedCust.totalSpentPaise, true)}
                  </Text>
                </View>
              </View>

              {Boolean(selectedCust.phone) && (
                <View style={styles.profileActions}>
                  <TouchableOpacity
                    onPress={() => openDialer(selectedCust.phone)}
                    style={[styles.profileBtn, { backgroundColor: tokens.accent }]}
                  >
                    <Phone size={14} color="#FFFFFF" />
                    <Text style={styles.profileBtnText}>{t('Direct Call', 'कॉल करें')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => openWhatsApp(selectedCust.phone)}
                    style={[styles.profileBtn, { backgroundColor: '#059669' }]}
                  >
                    <MessageCircle size={14} color="#FFFFFF" />
                    <Text style={styles.profileBtnText}>WhatsApp</Text>
                  </TouchableOpacity>
                </View>
              )}

              <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />
              <View style={styles.kvLine}>
                <Text style={[styles.k, { color: tokens.textMuted }]}>{t('Total Invoices', 'कुल बिल')}:</Text>
                <Text style={[styles.v, { color: tokens.textPrimary }]}>{selectedCust.billCount}</Text>
              </View>
              <View style={styles.kvLine}>
                <Text style={[styles.k, { color: tokens.textMuted }]}>{t('Last Purchase', 'अंतिम खरीद')}:</Text>
                <Text style={[styles.v, { color: tokens.textPrimary }]}>{selectedCust.lastDateLabel}</Text>
              </View>
            </DashboardCard>
          }
          renderItem={({ item: b }) => (
            <DashboardCard tokens={tokens} style={styles.billHistoryCard}>
              <View style={styles.billHead}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Receipt size={14} color={tokens.accent} />
                  <Text style={[styles.billNo, { color: tokens.accent }]}>{b.billNo}</Text>
                </View>
                <Text style={[styles.billAmt, { color: tokens.textPrimary }]}>
                  {formatRupees(Number(b.totalPaise || 0), true)}
                </Text>
              </View>

              <Text numberOfLines={1} style={[styles.prodLine, { color: tokens.textPrimary }]}>
                {b.productName} ({b.qty}x)
              </Text>

              <View style={styles.billFoot}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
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
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  searchWrap: { paddingHorizontal: 18, marginBottom: 8 },
  searchBox: { height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  searchInput: { flex: 1, fontSize: 13 },
  listContent: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 130, gap: 10 },
  custCard: { padding: 12, gap: 8 },
  cardTouch: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  custName: { fontSize: 14, fontWeight: '700' },
  custPhone: { fontSize: 11.5 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  spentText: { fontSize: 13, fontWeight: '800' },
  billCountBadge: { fontSize: 11 },
  quickActions: { flexDirection: 'row', gap: 8, paddingTop: 4, borderTopWidth: 1, borderTopColor: 'rgba(150,150,150,0.08)' },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  actionLabel: { fontSize: 11, fontWeight: '700' },
  emptyBox: { paddingTop: 40, alignItems: 'center' },
  emptyText: { fontSize: 13 },
  profileCard: { padding: 14, gap: 10, marginBottom: 6 },
  topProfileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  largeAvatar: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontSize: 16, fontWeight: '800' },
  profilePhone: { fontSize: 12 },
  profileSpent: { fontSize: 14, fontWeight: '800' },
  profileActions: { flexDirection: 'row', gap: 10, marginTop: 2 },
  profileBtn: { flex: 1, height: 38, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  profileBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  divider: { height: 1, marginVertical: 2 },
  kvLine: { flexDirection: 'row', justifyContent: 'space-between' },
  k: { fontSize: 12 },
  v: { fontSize: 12.5, fontWeight: '700' },
  billHistoryCard: { padding: 12, gap: 4 },
  billHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billNo: { fontSize: 13, fontWeight: '800' },
  billAmt: { fontSize: 14, fontWeight: '800' },
  prodLine: { fontSize: 13, fontWeight: '600' },
  billFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  billDate: { fontSize: 11 },
  billMode: { fontSize: 11, fontWeight: '700' },
});