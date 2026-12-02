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
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  X,
} from 'lucide-react-native';
import { useInventory, BillingRecord } from '../../../context/InventoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import type { WarrantyFilterTab } from './types';

interface Props {
  tokens: MobileThemeTokens;
  onBack: () => void;
}

export const WarrantyModuleScreen: React.FC<Props> = ({ tokens, onBack }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;
  const bills: BillingRecord[] = Array.isArray(invCtx?.bills) ? invCtx.bills : [];
  const isWarrantyExpired = invCtx?.isWarrantyExpired;

  const [tab, setTab] = useState<WarrantyFilterTab>('active');
  const [search, setSearch] = useState('');

  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  const warranties = useMemo(() => {
    return bills.filter((b) => Number(b.warrantyMonths || 0) > 0);
  }, [bills]);

  const filtered = useMemo(() => {
    return warranties.filter((w) => {
      const exp = Number(w.warrantyExpiresAtMs || 0);
      const isExp = typeof isWarrantyExpired === 'function' ? isWarrantyExpired(w) : now > exp;
      const isExpiringSoon = !isExp && exp - now <= thirtyDaysMs;

      if (tab === 'active' && isExp) return false;
      if (tab === 'expiring' && !isExpiringSoon) return false;
      if (tab === 'expired' && !isExp) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        w.customerName.toLowerCase().includes(q) ||
        w.customerPhone.includes(q) ||
        w.productName.toLowerCase().includes(q) ||
        w.billNo.toLowerCase().includes(q)
      );
    });
  }, [warranties, tab, search, isWarrantyExpired, now]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Warranty Tracking', 'वारंटी ट्रैकिंग')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {warranties.length} {t('registered warranties', 'कुल पंजीकृत वारंटी')}
          </Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        {(['all', 'active', 'expiring', 'expired'] as WarrantyFilterTab[]).map((tb) => {
          const active = tab === tb;
          return (
            <TouchableOpacity
              key={tb}
              onPress={() => setTab(tb)}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? tokens.accent : tokens.subtleBg,
                },
              ]}
            >
              <Text style={[styles.tabText, { color: active ? '#FFFFFF' : tokens.textSecondary }]}>
                {tb === 'all'
                  ? t('All', 'सभी')
                  : tb === 'active'
                    ? t('Active', 'सक्रिय')
                    : tb === 'expiring'
                      ? t('Expiring Soon', 'जल्द समाप्त')
                      : t('Expired', 'समाप्त')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Search */}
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
            placeholder={t('Search customer, item, bill...', 'ग्राहक, सामान या बिल से खोजें...')}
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

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const exp = Number(item.warrantyExpiresAtMs || 0);
          const isExp = typeof isWarrantyExpired === 'function' ? isWarrantyExpired(item) : now > exp;
          const isExpiringSoon = !isExp && exp - now <= thirtyDaysMs;

          return (
            <DashboardCard tokens={tokens} style={styles.wCard}>
              <View style={styles.wHead}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.wProd, { color: tokens.textPrimary }]}>
                    {item.productName}
                  </Text>
                  <Text style={[styles.wBill, { color: tokens.textMuted }]}>
                    Bill #{item.billNo} • {formatRupees(Number(item.totalPaise || 0), true)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.wBadge,
                    {
                      backgroundColor: isExp
                        ? 'rgba(220, 38, 38, 0.12)'
                        : isExpiringSoon
                          ? 'rgba(217, 119, 6, 0.12)'
                          : 'rgba(5, 150, 105, 0.12)',
                    },
                  ]}
                >
                  {isExp ? (
                    <ShieldX size={12} color="#DC2626" />
                  ) : isExpiringSoon ? (
                    <ShieldAlert size={12} color="#D97706" />
                  ) : (
                    <ShieldCheck size={12} color="#059669" />
                  )}
                  <Text
                    style={[
                      styles.wBadgeText,
                      { color: isExp ? '#DC2626' : isExpiringSoon ? '#D97706' : '#059669' },
                    ]}
                  >
                    {isExp
                      ? t('Expired', 'समाप्त')
                      : isExpiringSoon
                        ? t('Expiring Soon', 'जल्द समाप्त')
                        : `${item.warrantyMonths} Mo Active`}
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

              <View style={styles.wFoot}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.custName, { color: tokens.textPrimary }]}>
                    {item.customerName}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                    <Calendar size={11} color={tokens.textMuted} />
                    <Text style={[styles.expLabel, { color: tokens.textMuted }]}>
                      {t('Expires', 'समाप्ति')}: {item.warrantyExpiryLabel}
                    </Text>
                  </View>
                </View>

                {Boolean(item.customerPhone) && (
                  <TouchableOpacity
                    onPress={() => Linking.openURL(`tel:${item.customerPhone}`).catch(() => {})}
                    style={[styles.callBtn, { backgroundColor: tokens.subtleBg }]}
                  >
                    <Phone size={13} color={tokens.textPrimary} />
                    <Text style={[styles.callBtnText, { color: tokens.textPrimary }]}>
                      {t('Call', 'कॉल')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </DashboardCard>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
              {t('No warranty records match this category.', 'इस श्रेणी में कोई वारंटी रिकॉर्ड नहीं मिला।')}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  tabsRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 18, marginBottom: 8 },
  tabChip: { flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 11.5, fontWeight: '700' },
  searchWrap: { paddingHorizontal: 18, marginBottom: 8 },
  searchBox: { height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  searchInput: { flex: 1, fontSize: 13 },
  listContent: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 130, gap: 10 },
  wCard: { padding: 12, gap: 6 },
  wHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  wProd: { fontSize: 13.5, fontWeight: '700' },
  wBill: { fontSize: 11.5, marginTop: 1 },
  wBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  wBadgeText: { fontSize: 10.5, fontWeight: '700' },
  divider: { height: 1, marginVertical: 2 },
  wFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  custName: { fontSize: 12.5, fontWeight: '600' },
  expLabel: { fontSize: 11 },
  callBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  callBtnText: { fontSize: 11, fontWeight: '700' },
  emptyBox: { paddingTop: 40, alignItems: 'center' },
  emptyText: { fontSize: 13 },
});