import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  Users,
  Search,
  Phone,
  IndianRupee,
  X,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import {
  useInventory,
  PaymentMode,
} from '../../context/InventoryContext';
import {
  SaasPalette,
  SaasCard,
  SaasPill,
  SaasButton,
  SaasField,
} from '../../components/SaasPrimitives';

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  address?: string;
  totalPurchasesPaise: number;
  outstandingPaise: number;
  billCount: number;
  lastPurchaseLabel: string;
}

export const DesktopCustomersView: React.FC<{ palette: SaasPalette }> = ({
  palette,
}) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as {
    customers?: CustomerRecord[];
    recordCustomerDuePayment?: (
      customerId: string,
      amountRupees: number,
      paymentMode: PaymentMode,
      note?: string
    ) => boolean;
  };

  const customers: CustomerRecord[] = Array.isArray(invCtx.customers)
    ? invCtx.customers
    : [];
  const recordCustomerDuePayment = invCtx.recordCustomerDuePayment;

  const [query, setQuery] = useState('');
  const [settleAmounts, setSettleAmounts] = useState<Record<string, string>>({});
  const [settleModes, setSettleModes] = useState<Record<string, PaymentMode>>({});

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const totals = useMemo(() => {
    const totalCustomers = customers.length;
    const totalBusinessPaise = customers.reduce(
      (s: number, c: CustomerRecord) => s + (c.totalPurchasesPaise || 0),
      0
    );
    const totalDuePaise = customers.reduce(
      (s: number, c: CustomerRecord) => s + (c.outstandingPaise || 0),
      0
    );
    return { totalCustomers, totalBusinessPaise, totalDuePaise };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c: CustomerRecord) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }, [customers, query]);

  const handleSettle = (custId: string, maxDuePaise: number) => {
    const maxRupees = Math.round(maxDuePaise / 100);
    const rawVal = settleAmounts[custId];
    const amtRupees =
      rawVal && rawVal.trim() !== '' ? Number(rawVal) : maxRupees;

    if (!Number.isFinite(amtRupees) || amtRupees <= 0) {
      Alert.alert(
        t('Invalid Amount', 'गलत राशि'),
        t('Enter a valid payment amount.', 'सही भुगतान राशि डालें।')
      );
      return;
    }

    const mode: PaymentMode = settleModes[custId] || 'UPI';
    const ok =
      typeof recordCustomerDuePayment === 'function'
        ? recordCustomerDuePayment(custId, amtRupees, mode)
        : false;

    if (!ok) {
      Alert.alert(
        t('No Due Balance', 'कोई बकाया नहीं है'),
        t('This customer has no pending balance.', 'इस ग्राहक पर कोई बकाया राशि नहीं है।')
      );
      return;
    }

    setSettleAmounts((prev) => ({ ...prev, [custId]: '' }));
    Alert.alert(
      t('Payment Recorded', 'भुगतान दर्ज हुआ'),
      `₹${Math.min(maxRupees, amtRupees)} (${mode})`
    );
  };

  return (
    <View style={styles.container}>
      {/* Summary Cards */}
      <View style={styles.kpiRow}>
        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Total Customers', 'कुल ग्राहक')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.blue }]}>
            {totals.totalCustomers}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Total Purchases', 'कुल खरीद')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {formatINR(totals.totalBusinessPaise)}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Customer Due Balance', 'ग्राहक बकाया')}
          </Text>
          <Text
            style={[
              styles.kpiVal,
              { color: totals.totalDuePaise > 0 ? palette.error : palette.success },
            ]}
          >
            {formatINR(totals.totalDuePaise)}
          </Text>
        </SaasCard>
      </View>

      {/* Customer Directory & Due Settlement */}
      <SaasCard palette={palette}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Users size={18} color={palette.blue} />
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('Customer Directory & Dues', 'ग्राहक सूची व बकाया')} ({filtered.length})
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.cardSub, borderColor: palette.border },
          ]}
        >
          <Search size={16} color={palette.muted} />
          <SaasField
            placeholder={t(
              'Search customer by name or phone...',
              'नाम या फ़ोन नंबर से ग्राहक खोजें...'
            )}
            value={query}
            onChangeText={setQuery}
            palette={palette}
            containerStyle={{ flex: 1 }}
            style={{ height: 38, borderWidth: 0, backgroundColor: 'transparent' }}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <X size={15} color={palette.muted} />
            </TouchableOpacity>
          )}
        </View>

        {filtered.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.metaSmall, { color: palette.muted }]}>
              {t(
                'No customers found yet. Create a bill with a customer name to add records.',
                'अभी कोई ग्राहक रिकॉर्ड नहीं है। बिल बनाते समय ग्राहक का नाम भरें।'
              )}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((c: CustomerRecord) => {
              const hasDue = (c.outstandingPaise || 0) > 0;
              const currentMode = settleModes[c.id] || 'UPI';

              return (
                <View
                  key={c.id}
                  style={[
                    styles.custCard,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.custTop}>
                    <View style={{ gap: 3 }}>
                      <Text style={[styles.custName, { color: palette.text }]}>
                        {c.name}
                      </Text>
                      <View style={styles.titleRow}>
                        <Phone size={13} color={palette.muted} />
                        <Text style={[styles.metaSmall, { color: palette.muted }]}>
                          {c.phone || t('No phone', 'फ़ोन नहीं')} • {c.billCount || 0}{' '}
                          {t('bills', 'बिल')} • {t('Last:', 'आखिरी:')} {c.lastPurchaseLabel || '-'}
                        </Text>
                      </View>
                    </View>

                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <Text style={[styles.totalAmt, { color: palette.text }]}>
                        {t('Purchased:', 'खरीद:')} {formatINR(c.totalPurchasesPaise || 0)}
                      </Text>
                      <SaasPill
                        label={
                          hasDue
                            ? `${t('Due', 'बकाया')} ${formatINR(c.outstandingPaise)}`
                            : t('Cleared', 'क्लियर')
                        }
                        tone={hasDue ? 'red' : 'green'}
                        palette={palette}
                      />
                    </View>
                  </View>

                  {hasDue && (
                    <View style={styles.settleRow}>
                      <SaasField
                        placeholder={String(Math.round(c.outstandingPaise / 100))}
                        keyboardType="numeric"
                        value={settleAmounts[c.id] || ''}
                        onChangeText={(v: string) =>
                          setSettleAmounts((prev) => ({ ...prev, [c.id]: v }))
                        }
                        palette={palette}
                        containerStyle={{ width: 130 }}
                        style={{ height: 38 }}
                      />

                      {(['UPI', 'Cash'] as PaymentMode[]).map((m) => {
                        const active = currentMode === m;
                        return (
                          <TouchableOpacity
                            key={m}
                            style={[
                              styles.modeBtn,
                              {
                                backgroundColor: active ? palette.blue : palette.card,
                                borderColor: active ? palette.blue : palette.border,
                              },
                            ]}
                            onPress={() =>
                              setSettleModes((prev) => ({ ...prev, [c.id]: m }))
                            }
                          >
                            <Text
                              style={{
                                color: active ? '#FFFFFF' : palette.text,
                                fontSize: 12,
                                fontWeight: '700',
                              }}
                            >
                              {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}

                      <SaasButton
                        title={t('Receive Due', 'बकाया लें')}
                        icon={<IndianRupee size={14} color="#FFFFFF" />}
                        onPress={() => handleSettle(c.id, c.outstandingPaise)}
                        palette={palette}
                        style={{ height: 38, paddingVertical: 0, paddingHorizontal: 14 }}
                      />
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </SaasCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 20 },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kpiCard: { flex: 1, minWidth: 200, padding: 16, gap: 4 },
  kpiLabel: { fontSize: 12, fontWeight: '600' },
  kpiVal: { fontSize: 22, fontWeight: '800' },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  emptyBox: { padding: 18, borderRadius: 12, borderWidth: 1 },
  metaSmall: { fontSize: 12 },
  custCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  custTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 10,
  },
  custName: { fontSize: 14.5, fontWeight: '700' },
  totalAmt: { fontSize: 13.5, fontWeight: '800' },
  settleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  modeBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});