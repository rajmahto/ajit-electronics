import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bell,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Search,
  Wrench,
} from 'lucide-react-native';
import { BUSINESS_CONFIG } from '../../config/business.config';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import * as RepairCtx from '../../context/RepairContext';
import type { RepairTicketItem } from './types/customer.types';

interface Props {
  initialQuery?: string;
  sessionTickets?: RepairTicketItem[];
}

export const StatusPage: React.FC<Props> = ({
  initialQuery = '',
  sessionTickets = [],
}) => {
  const { t } = useLanguage();
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';

  const repairModule: any = RepairCtx;
  const ctxValue: any =
    typeof repairModule.useRepairContext === 'function'
      ? repairModule.useRepairContext()
      : typeof repairModule.useRepair === 'function'
      ? repairModule.useRepair()
      : {};

  const contextTickets: RepairTicketItem[] = Array.isArray(ctxValue?.tickets)
    ? ctxValue.tickets
    : Array.isArray(ctxValue?.repairs)
    ? ctxValue.repairs
    : [];

  // Merge context tickets and session-generated tokens so generated IDs always show up
  const allTickets = useMemo(() => {
    const map = new Map<string, RepairTicketItem>();
    [...sessionTickets, ...contextTickets].forEach((tk) => {
      if (tk?.id) {
        map.set(String(tk.id), tk);
      }
    });
    return Array.from(map.values());
  }, [sessionTickets, contextTickets]);

  const [query, setQuery] = useState(initialQuery);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    initialQuery || (allTickets[0]?.id ?? '')
  );
  const [offerRateInput, setOfferRateInput] = useState('');
  const [localUpdates, setLocalUpdates] = useState<
    Record<string, Partial<RepairTicketItem>>
  >({});

  const cfg: any = BUSINESS_CONFIG || {};
  const shopName: string = cfg.name || cfg.tradeName || 'AJIT ENTERPRISES';
  const shopPhone: string = cfg.primaryPhone || '';
  const waPhone: string = cfg.whatsappPhone || shopPhone;

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setSelectedTicketId(initialQuery);
    } else if (!selectedTicketId && allTickets[0]?.id) {
      setSelectedTicketId(allTickets[0].id);
    }
  }, [initialQuery, allTickets, selectedTicketId]);

  const handleSearch = () => {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      if (allTickets[0]?.id) setSelectedTicketId(allTickets[0].id);
      return;
    }

    const found = allTickets.find(
      (tk) =>
        String(tk.id || '').toLowerCase() === clean ||
        String(tk.id || '').toLowerCase().includes(clean) ||
        String(tk.phone || '').toLowerCase().includes(clean)
    );

    if (found?.id) {
      setSelectedTicketId(found.id);
    } else {
      Alert.alert(
        t('Token not found', 'टोकन नहीं मिला'),
        t(
          'No matching token ID or phone number found.',
          'इस टोकन या नंबर से कोई रिकॉर्ड नहीं मिला।'
        )
      );
    }
  };

  const activeTicket: RepairTicketItem | null = useMemo(() => {
    const base =
      allTickets.find((tk) => tk.id === selectedTicketId) ||
      allTickets[0] ||
      null;
    if (!base) return null;
    const patch = localUpdates[base.id] || {};
    return { ...base, ...patch };
  }, [allTickets, selectedTicketId, localUpdates]);

  const applyTicketPatch = async (
    ticketId: string,
    patch: Partial<RepairTicketItem>
  ) => {
    setLocalUpdates((prev) => ({
      ...prev,
      [ticketId]: { ...(prev[ticketId] || {}), ...patch },
    }));

    const updateFn =
      ctxValue?.updateTicket ||
      ctxValue?.updateTicketStatus ||
      ctxValue?.negotiateRate;
    if (typeof updateFn === 'function') {
      try {
        await updateFn(ticketId, patch);
      } catch {
        // Keep local state if context method signature differs
      }
    }
  };

  const handleSendNegotiation = async () => {
    if (!activeTicket) return;
    const numericRate = Number(offerRateInput.replace(/[^\d]/g, ''));
    if (!numericRate || numericRate <= 0) {
      Alert.alert(
        t('Enter rate', 'रेट लिखें'),
        t('Please enter your proposed rate in ₹.', 'कृपया ₹ में अपना रेट लिखें।')
      );
      return;
    }

    await applyTicketPatch(activeTicket.id, {
      negotiatedRate: numericRate,
      status: 'RATE_NEGOTIATION',
      rateNegotiationNote: t(
        `Customer proposed ₹${numericRate.toLocaleString('en-IN')}`,
        `ग्राहक ने ₹${numericRate.toLocaleString('en-IN')} का रेट प्रस्तावित किया`
      ),
    });

    setOfferRateInput('');
    Alert.alert(
      t('Rate sent for negotiation', 'रेट नेगोशिएशन भेजा गया'),
      `₹${numericRate.toLocaleString('en-IN')}`
    );
  };

  const handleAcceptShopRate = async () => {
    if (!activeTicket) return;
    const finalRate =
      activeTicket.negotiatedRate || activeTicket.rateAmount || 0;
    await applyTicketPatch(activeTicket.id, {
      rateAmount: finalRate > 0 ? finalRate : activeTicket.rateAmount,
      estimateApproved: true,
      status: 'IN_REPAIR',
    });
    Alert.alert(
      t('Rate confirmed', 'रेट कन्फर्म हो गया'),
      t('Repair will proceed at the agreed rate.', 'तय रेट पर रिपेयर आगे बढ़ेगा।')
    );
  };

  const getStatusBadge = (ticket: RepairTicketItem) => {
    if (ticket.estimateApproved) {
      return { bg: '#15803D', label: t('Rate approved', 'रेट स्वीकृत') };
    }
    switch (String(ticket.status || '').toUpperCase()) {
      case 'NEW_PART_ADDED':
        return { bg: '#B45309', label: t('New part added', 'नया पार्ट लगा') };
      case 'RATE_NEGOTIATION':
        return {
          bg: '#2563EB',
          label: t('Rate negotiation', 'रेट नेगोशिएशन'),
        };
      case 'READY_FOR_PICKUP':
      case 'READY':
      case 'DELIVERED':
        return { bg: '#15803D', label: t('Ready', 'तैयार') };
      case 'IN_REPAIR':
      case 'IN_PROGRESS':
        return { bg: '#2563EB', label: t('In repair', 'रिपेयर जारी') };
      default:
        return { bg: '#2563EB', label: t('Token issued', 'टोकन जारी') };
    }
  };

  const hasNewPartNotification = Boolean(
    activeTicket &&
      (activeTicket.newPartName ||
        activeTicket.newPartNotified ||
        String(activeTicket.status).toUpperCase() === 'NEW_PART_ADDED')
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: colors.text }]}>
        {t('Track token', 'टोकन ट्रैक करें')}
      </Text>

      <View style={styles.searchRow}>
        <TextInput
          placeholder={t('Token ID (e.g. AE-4082) or phone', 'टोकन ID या फोन')}
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          style={[
            styles.input,
            {
              backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />
        <TouchableOpacity
          onPress={handleSearch}
          activeOpacity={0.85}
          style={styles.searchBtn}
        >
          <Search size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Generated Tokens Quick Switcher (shows at least Token ID) */}
      {allTickets.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tokenChipsRow}
        >
          {allTickets.map((tk) => {
            const isSel = activeTicket?.id === tk.id;
            return (
              <TouchableOpacity
                key={tk.id}
                onPress={() => setSelectedTicketId(tk.id)}
                activeOpacity={0.8}
                style={[
                  styles.tokenChip,
                  {
                    backgroundColor: isSel
                      ? '#2563EB'
                      : isDark
                      ? '#1E293B'
                      : '#FFFFFF',
                    borderColor: isSel ? '#2563EB' : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tokenChipText,
                    { color: isSel ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {tk.id}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {activeTicket ? (
        <View
          style={[
            styles.ticketCard,
            {
              backgroundColor: isDark ? colors.card : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          {(() => {
            const badge = getStatusBadge(activeTicket);
            return (
              <View style={styles.ticketHeader}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.ticketId}>{activeTicket.id}</Text>
                  <Text style={[styles.deviceText, { color: colors.text }]}>
                    {activeTicket.deviceModel}
                  </Text>
                  <Text style={[styles.metaRow, { color: colors.textMuted }]}>
                    {activeTicket.category.toUpperCase()} • {activeTicket.issueDesc}
                  </Text>
                </View>

                <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                  <Text style={styles.statusText}>{badge.label}</Text>
                </View>
              </View>
            );
          })()}

          {Boolean(activeTicket.photoUri) && (
            <Image
              source={{ uri: activeTicket.photoUri }}
              style={styles.ticketPhoto}
              resizeMode="cover"
            />
          )}

          {/* New Part Notification Box */}
          <View
            style={[
              styles.notifyBox,
              {
                backgroundColor: hasNewPartNotification
                  ? isDark
                    ? 'rgba(180, 83, 9, 0.16)'
                    : '#FEF3C7'
                  : isDark
                  ? '#1E293B'
                  : '#F8FAFC',
                borderColor: hasNewPartNotification ? '#B45309' : colors.border,
              },
            ]}
          >
            <Bell
              size={16}
              color={hasNewPartNotification ? '#B45309' : '#2563EB'}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={[
                  styles.notifyTitle,
                  {
                    color: hasNewPartNotification ? '#B45309' : colors.text,
                  },
                ]}
              >
                {hasNewPartNotification
                  ? t('Owner added a new part', 'ओनर ने नया पार्ट लगाया है')
                  : t('Part & rate update', 'पार्ट और रेट अपडेट')}
              </Text>
              <Text style={[styles.notifyDesc, { color: colors.textMuted }]}>
                {activeTicket.newPartName
                  ? `${t('Part', 'पार्ट')}: ${activeTicket.newPartName}`
                  : t(
                      'When the owner adds a new part or updates rate, you will see it here for rate negotiation.',
                      'जब ओनर नया पार्ट लगाएगा या रेट डालेगा, यहाँ नेगोशिएशन दिखेगा।'
                    )}
              </Text>
            </View>
          </View>

          {/* Rate & Negotiation Section */}
          <View
            style={[
              styles.negotiationBox,
              {
                backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.negTitle, { color: colors.text }]}>
              {t('Rate & negotiation', 'रेट और नेगोशिएशन')}
            </Text>

            <View style={styles.rateSummaryRow}>
              <Text style={[styles.rateLabel, { color: colors.textMuted }]}>
                {t('Shop rate', 'दुकान का रेट')}:{' '}
                <Text style={[styles.rateVal, { color: colors.text }]}>
                  {activeTicket.rateAmount
                    ? `₹${activeTicket.rateAmount.toLocaleString('en-IN')}`
                    : t('Pending', 'बाकी')}
                </Text>
              </Text>

              <Text style={[styles.rateLabel, { color: colors.textMuted }]}>
                {t('Your offer', 'आपका रेट')}:{' '}
                <Text style={styles.offerVal}>
                  {activeTicket.negotiatedRate
                    ? `₹${activeTicket.negotiatedRate.toLocaleString('en-IN')}`
                    : t('Not set', 'नहीं डाला')}
                </Text>
              </Text>
            </View>

            {Boolean(activeTicket.rateNegotiationNote) && (
              <Text style={[styles.negNote, { color: colors.textMuted }]}>
                {activeTicket.rateNegotiationNote}
              </Text>
            )}

            <View style={styles.negInputRow}>
              <TextInput
                placeholder={t('Your rate (₹)', 'अपना रेट (₹)')}
                placeholderTextColor={colors.textMuted}
                value={offerRateInput}
                onChangeText={setOfferRateInput}
                keyboardType="numeric"
                style={[
                  styles.negInput,
                  {
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
              <TouchableOpacity
                onPress={handleSendNegotiation}
                activeOpacity={0.85}
                style={styles.negBtn}
              >
                <Wrench size={14} color="#FFFFFF" />
                <Text style={styles.negBtnText}>
                  {t('Negotiate', 'रेट भेजें')}
                </Text>
              </TouchableOpacity>
            </View>

            {!activeTicket.estimateApproved && (
              <TouchableOpacity
                onPress={handleAcceptShopRate}
                activeOpacity={0.85}
                style={styles.confirmRateBtn}
              >
                <CheckCircle2 size={15} color="#FFFFFF" />
                <Text style={styles.confirmRateText}>
                  {t('Accept & confirm rate', 'रेट स्वीकार करें')}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.actionRow}>
            {Boolean(shopPhone) && (
              <TouchableOpacity
                onPress={() =>
                  Linking.openURL(`tel:${shopPhone.replace(/\s+/g, '')}`)
                }
                activeOpacity={0.8}
                style={[styles.secondaryAction, { borderColor: colors.border }]}
              >
                <Phone size={15} color="#2563EB" />
                <Text style={styles.callShopText}>{t('Call', 'कॉल')}</Text>
              </TouchableOpacity>
            )}
            {Boolean(waPhone) && (
              <TouchableOpacity
                onPress={() => {
                  const msg = `Hello ${shopName}, token ${activeTicket.id} (${activeTicket.deviceModel}) rate/part update.`;
                  Linking.openURL(
                    `https://wa.me/${waPhone.replace(
                      /\D/g,
                      ''
                    )}?text=${encodeURIComponent(msg)}`
                  );
                }}
                activeOpacity={0.8}
                style={[styles.secondaryAction, { borderColor: colors.border }]}
              >
                <MessageCircle size={15} color="#15803D" />
                <Text style={styles.waShopText}>WhatsApp</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.emptyState,
            {
              backgroundColor: isDark ? colors.card : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <Clock size={32} color={colors.textMuted} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {t(
              'Generate a repair token first — your token ID and status will appear here.',
              'पहले टोकन बनाएं — आपकी टोकन ID और स्टेटस यहाँ दिखेगा।'
            )}
          </Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 112,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  searchBtn: {
    width: 44,
    height: 44,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  tokenChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  tokenChipText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  ticketCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  ticketId: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#2563EB',
  },
  deviceText: {
    fontSize: 16,
    fontWeight: '600',
  },
  metaRow: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  ticketPhoto: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  notifyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  notifyTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  notifyDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  negotiationBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  negTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  rateSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  rateLabel: {
    fontSize: 12.5,
  },
  rateVal: {
    fontWeight: '700',
  },
  offerVal: {
    fontWeight: '700',
    color: '#2563EB',
  },
  negNote: {
    fontSize: 12,
  },
  negInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  negInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 13.5,
    fontWeight: '600',
  },
  negBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6,
  },
  negBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
  confirmRateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#15803D',
    minHeight: 40,
    borderRadius: 10,
    gap: 6,
  },
  confirmRateText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 6,
  },
  secondaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  callShopText: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '600',
  },
  waShopText: {
    color: '#15803D',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});