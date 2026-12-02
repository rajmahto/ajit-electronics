import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, ReceiptText } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  bills: any[];
  onViewAll: () => void;
}

export const RecentBillsSection: React.FC<Props> = ({ tokens, bills, onViewAll }) => {
  const { t } = useLanguage();

  const recentList = bills.slice(0, 5);

  return (
    <DashboardCard tokens={tokens} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.rowAlign}>
          <ReceiptText size={17} color={tokens.accent} />
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Recent Invoices', 'हाल के बिल')}
          </Text>
        </View>

        <TouchableOpacity activeOpacity={0.7} onPress={onViewAll} style={styles.viewAllBtn}>
          <Text style={[styles.viewAllText, { color: tokens.accent }]}>{t('View All', 'सभी देखें')}</Text>
          <ChevronRight size={14} color={tokens.accent} />
        </TouchableOpacity>
      </View>

      {recentList.length === 0 ? (
        <View style={[styles.emptyWrap, { backgroundColor: tokens.subtleBg }]}>
          <Text style={[styles.emptyText, { color: tokens.textSecondary }]}>
            {t('No billing records found yet.', 'अभी कोई बिलिंग रिकॉर्ड उपलब्ध नहीं है।')}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {recentList.map((b: any) => {
            const isUpi = String(b.paymentMode || '').toUpperCase() === 'UPI';
            return (
              <View key={b.id} style={[styles.billLine, { backgroundColor: tokens.subtleBg }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={[styles.customerText, { color: tokens.textPrimary }]}>
                    {b.customerName || t('Walk-in Customer', 'दुकान ग्राहक')}
                  </Text>
                  <Text style={[styles.subDetail, { color: tokens.textMuted }]}>
                    {b.billNo} • {b.purchasedDateLabel || 'Today'}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[styles.amount, { color: tokens.textPrimary }]}>
                    {formatRupees(Number(b.totalPaise || 0), true)}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: isUpi ? 'rgba(37, 99, 235, 0.12)' : 'rgba(5, 150, 105, 0.12)' }]}>
                    <Text style={[styles.badgeText, { color: isUpi ? tokens.accent : '#059669' }]}>
                      {b.paymentMode || 'Cash'}
                    </Text>
                  </View>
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
    padding: 12,
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '500',
  },
  list: { gap: 8 },
  billLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
  },
  customerText: {
    fontSize: 13,
    fontWeight: '700',
  },
  subDetail: {
    fontSize: 11,
  },
  amount: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});