import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, ChevronRight, Clock, Wrench } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  pendingCount: number;
  acceptedCount: number;
  onViewAll: () => void;
}

export const RepairSummarySection: React.FC<Props> = ({
  tokens,
  pendingCount,
  acceptedCount,
  onViewAll,
}) => {
  const { t } = useLanguage();

  return (
    <DashboardCard tokens={tokens} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.rowAlign}>
          <Wrench size={17} color="#D97706" />
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Repair Pipeline', 'रिपेयर पाइपलाइन')}
          </Text>
        </View>

        <TouchableOpacity activeOpacity={0.7} onPress={onViewAll} style={styles.viewAllBtn}>
          <Text style={[styles.viewAllText, { color: tokens.accent }]}>{t('View All', 'सभी देखें')}</Text>
          <ChevronRight size={14} color={tokens.accent} />
        </TouchableOpacity>
      </View>

      <View style={styles.rowStats}>
        <View style={[styles.statBox, { backgroundColor: tokens.subtleBg }]}>
          <View style={styles.statTop}>
            <Clock size={14} color="#D97706" />
            <Text style={[styles.statLabel, { color: tokens.textSecondary }]}>
              {t('Pending', 'पेंडिंग')}
            </Text>
          </View>
          <Text style={[styles.statCount, { color: '#D97706' }]}>{pendingCount}</Text>
        </View>

        <View style={[styles.statBox, { backgroundColor: tokens.subtleBg }]}>
          <View style={styles.statTop}>
            <CheckCircle2 size={14} color="#059669" />
            <Text style={[styles.statLabel, { color: tokens.textSecondary }]}>
              {t('Accepted', 'स्वीकृत')}
            </Text>
          </View>
          <Text style={[styles.statCount, { color: '#059669' }]}>{acceptedCount}</Text>
        </View>
      </View>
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
  rowStats: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    gap: 4,
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  statCount: {
    fontSize: 20,
    fontWeight: '800',
  },
});