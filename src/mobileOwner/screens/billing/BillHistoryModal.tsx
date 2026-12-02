import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import { DashboardCard } from '../../components/common/DashboardCard';

interface Props {
  visible: boolean;
  tokens: MobileThemeTokens;
  bills: any[];
  onClose: () => void;
}

export const BillHistoryModal: React.FC<Props> = ({
  visible,
  tokens,
  bills,
  onClose,
}) => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bills;
    return bills.filter((b: any) => {
      const billNo = String(b.billNo || '').toLowerCase();
      const name = String(b.customerName || '').toLowerCase();
      const phone = String(b.customerPhone || '').toLowerCase();
      const prod = String(b.productName || '').toLowerCase();
      return billNo.includes(q) || name.includes(q) || phone.includes(q) || prod.includes(q);
    });
  }, [bills, search]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: tokens.canvasBg }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: tokens.textPrimary }]}>
            {t('Bill History', 'बिल इतिहास')} ({bills.length})
          </Text>
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}>
            <X size={18} color={tokens.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchBox}>
          <Search size={16} color={tokens.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('Search by Bill No, Customer...', 'बिल नंबर या ग्राहक से खोजें...')}
            placeholderTextColor={tokens.textMuted}
            style={[styles.searchInput, { color: tokens.textPrimary }]}
          />
        </View>

        <FlatList
          data={filteredBills}
          keyExtractor={(b) => b.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: b }) => (
            <DashboardCard tokens={tokens} style={styles.billItem}>
              <View style={styles.billHead}>
                <Text style={[styles.billNo, { color: tokens.accent }]}>{b.billNo}</Text>
                <Text style={[styles.billAmt, { color: tokens.textPrimary }]}>
                  {formatRupees(Number(b.totalPaise || 0), true)}
                </Text>
              </View>

              <Text numberOfLines={1} style={[styles.prodName, { color: tokens.textPrimary }]}>
                {b.productName} ({b.qty || 1}x)
              </Text>

              <View style={styles.billMeta}>
                <Text style={[styles.metaText, { color: tokens.textMuted }]}>
                  {b.customerName || t('Walk-in Customer', 'दुकान ग्राहक')} • {b.purchasedDateLabel || 'Today'}
                </Text>
                <View style={[styles.modeTag, { backgroundColor: tokens.subtleBg }]}>
                  <Text style={[styles.modeTagText, { color: tokens.textSecondary }]}>
                    {b.paymentMode || 'Cash'}
                  </Text>
                </View>
              </View>
            </DashboardCard>
          )}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
                {t('No bills found.', 'कोई बिल नहीं मिला।')}
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 18,
    marginBottom: 8,
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(150, 150, 150, 0.08)',
  },
  searchInput: { flex: 1, fontSize: 13 },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 40,
    gap: 10,
  },
  billItem: {
    padding: 12,
    gap: 4,
  },
  billHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billNo: {
    fontSize: 13,
    fontWeight: '800',
  },
  billAmt: {
    fontSize: 14,
    fontWeight: '800',
  },
  prodName: {
    fontSize: 13,
    fontWeight: '600',
  },
  billMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  metaText: {
    fontSize: 11,
  },
  modeTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  modeTagText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  emptyWrap: {
    paddingTop: 50,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
});