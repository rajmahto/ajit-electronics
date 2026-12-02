import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  visible: boolean;
  tokens: MobileThemeTokens;
  product: any | null;
  transactions: any[];
  onClose: () => void;
}

type HistoryFilter = 'all' | 'purchase' | 'sale' | 'expense';

export const StockHistoryModalView: React.FC<Props> = ({
  visible,
  tokens,
  product,
  transactions,
  onClose,
}) => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const productTxns = useMemo(() => {
    if (!product) return [];
    const prodId = String(product.id);
    const prodName = String(product.name || '').toLowerCase();

    return transactions.filter((tx: any) => {
      const matchesProduct =
        String(tx.productId || '') === prodId ||
        String(tx.note || '').toLowerCase().includes(prodName);
      if (!matchesProduct) return false;
      if (filter === 'all') return true;
      return String(tx.type || '').toLowerCase() === filter;
    });
  }, [product, transactions, filter]);

  if (!product) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: tokens.canvasBg }]}>
        <View style={[styles.header, { borderBottomColor: tokens.cardBorder, borderBottomWidth: tokens.hairlineWidth }]}>
          <Text numberOfLines={1} style={[styles.title, { color: tokens.textPrimary, flex: 1 }]}>
            {product.name} • {t('Stock History', 'स्टॉक हिस्ट्री')}
          </Text>
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: tokens.subtleBg }]}>
            <X size={18} color={tokens.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          {(
            [
              { k: 'all', label: t('All', 'सभी') },
              { k: 'purchase', label: t('In / Purchase', 'आवक / खरीद') },
              { k: 'sale', label: t('Sales', 'बिक्री') },
              { k: 'expense', label: t('Adjustments', 'समायोजन') },
            ] as { k: HistoryFilter; label: string }[]
          ).map((f) => {
            const active = filter === f.k;
            return (
              <TouchableOpacity
                key={f.k}
                onPress={() => setFilter(f.k)}
                style={[styles.fChip, { backgroundColor: active ? tokens.accent : tokens.subtleBg }]}
              >
                <Text style={[styles.fText, { color: active ? '#FFFFFF' : tokens.textSecondary }]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <FlatList
          data={productTxns}
          keyExtractor={(item, i) => String(item.id || i)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <DashboardCard tokens={tokens} style={styles.itemCard}>
              <View style={styles.topLine}>
                <Text style={[styles.typeBadge, { color: tokens.accent }]}>
                  {String(item.type || 'ENTRY').toUpperCase()}
                </Text>
                <Text style={[styles.dateText, { color: tokens.textMuted }]}>
                  {item.dateLabel || ''}
                </Text>
              </View>

              <Text style={[styles.qtyLine, { color: tokens.textPrimary }]}>
                {t('Qty', 'मात्रा')}: {item.qty || 0} • {formatRupees(Number(item.totalPaise || 0), true)}
              </Text>

              {Boolean(item.note) && (
                <Text style={[styles.noteText, { color: tokens.textSecondary }]}>
                  {item.note}
                </Text>
              )}
            </DashboardCard>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
                {t('No movement history recorded for this item yet.', 'इस सामान के लिए अभी कोई स्टॉक हिस्ट्री दर्ज नहीं है।')}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 10,
  },
  title: { fontSize: 17, fontWeight: '800' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexWrap: 'wrap',
  },
  fChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12 },
  fText: { fontSize: 11.5, fontWeight: '700' },
  listContent: { padding: 18, gap: 10, paddingBottom: 40 },
  itemCard: { padding: 12, gap: 4 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadge: { fontSize: 11, fontWeight: '800' },
  dateText: { fontSize: 11 },
  qtyLine: { fontSize: 13.5, fontWeight: '700' },
  noteText: { fontSize: 12 },
  emptyBox: { paddingTop: 50, alignItems: 'center' },
  emptyText: { fontSize: 13 },
});