import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import {
  ShieldCheck,
  ShieldAlert,
  FileText,
  MessageCircle,
  Search,
  X,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory, BillingRecord } from '../../context/InventoryContext';
import {
  SaasPalette,
  SaasCard,
  SaasPill,
  SaasButton,
  SaasField,
} from '../../components/SaasPrimitives';
import {
  openReceiptPdfOrPrint,
  sendReceiptToCustomerWhatsApp,
} from '../../utils/receiptShare';
import { getAutoProductPhoto } from '../../utils/catalogImages';

type RecordFilter = 'all' | 'active' | 'completed';

export const DesktopRecordsView: React.FC<{ palette: SaasPalette }> = ({
  palette,
}) => {
  const { t } = useLanguage();
  const { bills, isWarrantyExpired } = useInventory();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RecordFilter>('all');

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const stats = useMemo(() => {
    const totalBills = bills.length;
    const withWarranty = bills.filter((b) => b.warrantyMonths > 0);
    const activeCount = withWarranty.filter((b) => !isWarrantyExpired(b)).length;
    const completedCount = withWarranty.filter((b) => isWarrantyExpired(b)).length;
    return { totalBills, activeCount, completedCount };
  }, [bills, isWarrantyExpired]);

  const filteredBills = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bills.filter((b) => {
      const hasW = b.warrantyMonths > 0;
      const exp = hasW && isWarrantyExpired(b);

      if (filter === 'active' && (!hasW || exp)) return false;
      if (filter === 'completed' && !exp) return false;

      if (!q) return true;
      return (
        b.billNo.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        (b.customerPhone || '').toLowerCase().includes(q) ||
        b.productName.toLowerCase().includes(q) ||
        b.brand.toLowerCase().includes(q)
      );
    });
  }, [bills, query, filter, isWarrantyExpired]);

  const renderBillCard = (b: BillingRecord) => {
    const hasWarranty = b.warrantyMonths > 0;
    const expired = hasWarranty && isWarrantyExpired(b);
    const statusLabel = expired
      ? t('Warranty Completed', 'वारंटी समाप्त')
      : t('Warranty Active', 'वारंटी चालू');

    return (
      <View
        key={b.id}
        style={[
          styles.recordCard,
          { backgroundColor: palette.cardSub, borderColor: palette.border },
        ]}
      >
        <View style={styles.recordTop}>
          <View style={styles.recordLeft}>
            <Image
              source={{
                uri: b.imageUri || getAutoProductPhoto(b.productName, b.category),
              }}
              style={styles.recordThumb}
              resizeMode="cover"
            />
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.rowWrap}>
                <Text style={[styles.billNoText, { color: palette.blue }]}>
                  {b.billNo}
                </Text>
                <Text style={[styles.itemTitle, { color: palette.text }]}>
                  • {b.customerName}
                </Text>
                {b.customerPhone ? (
                  <Text style={[styles.metaSmall, { color: palette.muted }]}>
                    ({b.customerPhone})
                  </Text>
                ) : null}
              </View>

              <Text style={[styles.itemTitle, { color: palette.text }]}>
                {b.brand} • {b.productName} × {b.qty}
              </Text>

              <Text style={[styles.metaSmall, { color: palette.muted }]}>
                {b.quality} • {b.paymentMode} • {t('Date:', 'तारीख:')}{' '}
                {b.purchasedDateLabel}
              </Text>

              <Text style={[styles.metaSmall, { color: palette.muted }]}>
                {hasWarranty
                  ? `${t('Warranty:', 'वारंटी:')} ${b.warrantyMonths} ${t('Months', 'महीने')} • ${t('Expires:', 'समाप्त:')} ${b.warrantyExpiryLabel}`
                  : t('Warranty: No Warranty', 'वारंटी: लागू नहीं')}
              </Text>
            </View>
          </View>

          <View style={styles.recordRight}>
            <Text style={[styles.amountText, { color: palette.text }]}>
              {formatINR(b.totalPaise)}
            </Text>
            {hasWarranty && (
              <SaasPill
                label={statusLabel}
                tone={expired ? 'red' : 'green'}
                palette={palette}
              />
            )}
          </View>
        </View>

        <View style={styles.actionRow}>
          <SaasButton
            title={t('PDF / Print', 'PDF / प्रिंट')}
            variant="secondary"
            icon={<FileText size={15} color={palette.text} />}
            onPress={() => openReceiptPdfOrPrint(b, statusLabel)}
            palette={palette}
            style={{ height: 38, paddingVertical: 0, paddingHorizontal: 14 }}
          />

          <SaasButton
            title={t('WhatsApp', 'व्हाट्सएप')}
            icon={<MessageCircle size={15} color="#FFFFFF" />}
            onPress={() => sendReceiptToCustomerWhatsApp(b, statusLabel)}
            palette={palette}
            style={{
              height: 38,
              paddingVertical: 0,
              paddingHorizontal: 14,
              backgroundColor: palette.success,
              borderColor: palette.success,
            }}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Summary Cards */}
      <View style={styles.kpiRow}>
        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Total Bills', 'कुल बिल')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.blue }]}>
            {stats.totalBills}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <View style={styles.rowWrap}>
            <ShieldCheck size={16} color={palette.success} />
            <Text style={[styles.kpiLabel, { color: palette.muted }]}>
              {t('Active Warranties', 'चालू वारंटी')}
            </Text>
          </View>
          <Text style={[styles.kpiVal, { color: palette.success }]}>
            {stats.activeCount}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <View style={styles.rowWrap}>
            <ShieldAlert size={16} color={palette.error} />
            <Text style={[styles.kpiLabel, { color: palette.muted }]}>
              {t('Completed / Expired', 'समाप्त वारंटी')}
            </Text>
          </View>
          <Text style={[styles.kpiVal, { color: palette.error }]}>
            {stats.completedCount}
          </Text>
        </SaasCard>
      </View>

      {/* Search, Filter & Bills List */}
      <SaasCard palette={palette}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          {t('Bills & Warranty Ledger', 'बिल व वारंटी रिकॉर्ड')} ({filteredBills.length})
        </Text>

        <View style={styles.filterRow}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Search size={16} color={palette.muted} />
            <SaasField
              placeholder={t(
                'Search bill no, customer, phone, brand or product...',
                'बिल नंबर, ग्राहक, फ़ोन, कंपनी या सामान खोजें...'
              )}
              value={query}
              onChangeText={setQuery}
              palette={palette}
              containerStyle={{ flex: 1 }}
              style={{
                height: 38,
                borderWidth: 0,
                backgroundColor: 'transparent',
              }}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <X size={15} color={palette.muted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.rowWrap}>
            {(
              [
                { id: 'all', en: 'All Bills', hi: 'सभी बिल' },
                { id: 'active', en: 'Warranty Active', hi: 'वारंटी चालू' },
                { id: 'completed', en: 'Warranty Completed', hi: 'वारंटी समाप्त' },
              ] as const
            ).map((f) => {
              const active = filter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setFilter(f.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {t(f.en, f.hi)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {filteredBills.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.metaSmall, { color: palette.muted }]}>
              {t(
                'No matching bills or warranty records found.',
                'कोई मेल खाता बिल या वारंटी रिकॉर्ड नहीं मिला।'
              )}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filteredBills.map(renderBillCard)}
          </View>
        )}
      </SaasCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    minWidth: 200,
    padding: 16,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    minWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyBox: {
    padding: 18,
    borderRadius: 12,
    borderWidth: 1,
  },
  metaSmall: {
    fontSize: 12,
  },
  recordCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  recordTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 12,
  },
  recordLeft: {
    flex: 1,
    minWidth: 280,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recordThumb: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: '#0F172A',
  },
  billNoText: {
    fontSize: 13,
    fontWeight: '800',
  },
  itemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  recordRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  amountText: {
    fontSize: 16,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});