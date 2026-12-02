import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertCircle, ChevronRight, PackageCheck } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  items: any[];
  onViewAll: () => void;
}

export const StockAlertsSection: React.FC<Props> = ({ tokens, items, onViewAll }) => {
  const { t } = useLanguage();

  const alertItems = useMemo(() => {
    return items
      .filter((it: any) => Number(it.currentStock ?? 0) <= 5)
      .slice(0, 4);
  }, [items]);

  return (
    <DashboardCard tokens={tokens} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.rowAlign}>
          <AlertCircle size={17} color="#D97706" />
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Stock Alerts', 'स्टॉक चेतावनी')}
          </Text>
        </View>

        <TouchableOpacity activeOpacity={0.7} onPress={onViewAll} style={styles.viewAllBtn}>
          <Text style={[styles.viewAllText, { color: tokens.accent }]}>{t('View Stock', 'स्टॉक देखें')}</Text>
          <ChevronRight size={14} color={tokens.accent} />
        </TouchableOpacity>
      </View>

      {alertItems.length === 0 ? (
        <View style={[styles.emptyWrap, { backgroundColor: tokens.subtleBg }]}>
          <PackageCheck size={18} color="#059669" />
          <Text style={[styles.emptyText, { color: tokens.textSecondary }]}>
            {t('All inventory levels are healthy (no items ≤ 5).', 'सभी सामान पर्याप्त स्टॉक में हैं (कोई सामान ≤ 5 नहीं)।')}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {alertItems.map((it: any) => {
            const isOutOfStock = Number(it.currentStock ?? 0) <= 0;
            return (
              <View key={it.id} style={[styles.itemRow, { backgroundColor: tokens.subtleBg }]}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.name, { color: tokens.textPrimary }]}>
                    {it.name}
                  </Text>
                  <Text style={[styles.brand, { color: tokens.textMuted }]}>
                    {it.brand || 'Generic'} • {it.category}
                  </Text>
                </View>

                <View style={[styles.stockPill, { backgroundColor: isOutOfStock ? 'rgba(220, 38, 38, 0.12)' : 'rgba(217, 119, 6, 0.12)' }]}>
                  <Text style={[styles.stockVal, { color: isOutOfStock ? '#DC2626' : '#D97706' }]}>
                    {isOutOfStock ? t('Out of stock', 'स्टॉक खत्म') : `${it.currentStock} ${it.unit || 'pcs'}`}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </DashboardCard>
  );
};

const styles = StyleSheet.create({
  card: { gap: 12 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  list: { gap: 8 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
  },
  name: {
    fontSize: 13,
    fontWeight: '700',
  },
  brand: {
    fontSize: 11,
    marginTop: 2,
  },
  stockPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  stockVal: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});