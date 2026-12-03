import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertCircle, Check, Search, Wrench } from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useRepair } from '../../context/RepairContext';
import { useTheme } from '../../context/ThemeContext';
import type { DesktopRepairTicket } from './types/desktop.types';

interface Props {
  initialQuery?: string;
  sessionTickets?: DesktopRepairTicket[];
}

const SAMPLE_TICKETS: DesktopRepairTicket[] = [
  {
    id: 'AE-4082',
    customerName: 'Rajesh Kulkarni',
    phone: '9876543210',
    category: 'fan',
    deviceModel: 'Crompton HighSpeed 1200mm Ceiling Fan',
    faultTags: ['Slow Speed / Capacitor'],
    issueDesc: 'Slow speed and bearing noise during operation.',
    photoUri:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    status: 'Awaiting Rate Approval',
    newPartName: '2.5 µF Capacitor + Bearing (6202)',
    newPartNote:
      'New part added during inspection. Updated shop estimate is ₹480.',
    estimateAmount: 480,
    proposedRate: 420,
    createdAt: 'Today, 10:15 AM',
  },
  {
    id: 'AE-4075',
    customerName: 'Suresh Verma',
    phone: '9822001122',
    category: 'pump',
    deviceModel: 'Kirloskar 0.5HP Self-Priming Pump',
    faultTags: ['Water Leak / Seal'],
    issueDesc: 'Shaft seal leaking water.',
    photoUri: '',
    status: 'Ready for Pickup',
    newPartName: 'Mechanical Shaft Seal',
    newPartNote: 'Seal replaced and tested under load.',
    estimateAmount: 650,
    rateConfirmed: true,
    createdAt: 'Yesterday, 04:30 PM',
  },
];

export const DesktopStatusPage: React.FC<Props> = ({
  initialQuery = '',
  sessionTickets = [],
}) => {
  const { t } = useLanguage();
  const { colors, theme } = useTheme();
  const repairCtx = useRepair() as any;
  const isDark = theme === 'dark';

  const [searchText, setSearchText] = useState(initialQuery || '');
  const [selectedId, setSelectedId] = useState<string>(
    initialQuery || sessionTickets[0]?.id || 'AE-4082'
  );
  const [customOverrides, setCustomOverrides] = useState<
    Record<string, Partial<DesktopRepairTicket>>
  >({});
  const [offerInput, setOfferInput] = useState('420');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (initialQuery) {
      setSearchText(initialQuery);
      setSelectedId(initialQuery);
    }
  }, [initialQuery]);

  const allTickets: DesktopRepairTicket[] = useMemo(() => {
    const ctxList = Array.isArray(repairCtx?.tickets) ? repairCtx.tickets : [];
    const mergedMap = new Map<string, DesktopRepairTicket>();

    [...sessionTickets, ...ctxList, ...SAMPLE_TICKETS].forEach((item: any) => {
      const id = String(item?.id || item?.tokenId || '').trim();
      if (!id) return;
      if (!mergedMap.has(id)) {
        mergedMap.set(id, {
          id,
          customerName: item?.customerName || 'Customer',
          phone: String(item?.phone || ''),
          category: item?.category || 'fan',
          deviceModel: item?.deviceModel || item?.itemName || 'Repair Item',
          faultTags: Array.isArray(item?.faultTags) ? item.faultTags : [],
          issueDesc: item?.issueDesc || item?.problem || '',
          photoUri: item?.photoUri || '',
          status: item?.status || 'TOKEN_ISSUED',
          newPartName: item?.newPartName || '',
          newPartNote: item?.newPartNote || '',
          estimateAmount: Number(item?.estimateAmount || item?.rateAmount || 480),
          proposedRate: item?.proposedRate,
          rateConfirmed: Boolean(item?.rateConfirmed || item?.estimateApproved),
          createdAt: item?.createdAt || 'Today',
        });
      }
    });

    return Array.from(mergedMap.values()).map((tItem) => ({
      ...tItem,
      ...(customOverrides[tItem.id] || {}),
    }));
  }, [repairCtx?.tickets, sessionTickets, customOverrides]);

  const filteredTickets = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return allTickets;
    return allTickets.filter(
      (tk) =>
        tk.id.toLowerCase().includes(q) ||
        tk.phone.toLowerCase().includes(q) ||
        tk.deviceModel.toLowerCase().includes(q)
    );
  }, [allTickets, searchText]);

  const activeTicket = useMemo(() => {
    const found =
      filteredTickets.find((tk) => tk.id === selectedId) ||
      allTickets.find((tk) => tk.id === selectedId) ||
      filteredTickets[0] ||
      allTickets[0];
    return found;
  }, [filteredTickets, allTickets, selectedId]);

  useEffect(() => {
    if (activeTicket) {
      setOfferInput(
        String(activeTicket.proposedRate || activeTicket.estimateAmount || 420)
      );
      setFeedbackMsg('');
    }
  }, [activeTicket?.id]);

  const handleSendProposal = async () => {
    if (!activeTicket) return;
    const numericOffer = Number(offerInput);
    if (!numericOffer || numericOffer <= 0) {
      Alert.alert(t('Enter valid rate in ₹', 'कृपया सही रेट (₹) दर्ज करें'));
      return;
    }

    setCustomOverrides((prev) => ({
      ...prev,
      [activeTicket.id]: {
        ...(prev[activeTicket.id] || {}),
        proposedRate: numericOffer,
        status: 'Rate Negotiation Sent',
      },
    }));

    try {
      if (typeof repairCtx?.proposeRate === 'function') {
        await repairCtx.proposeRate(activeTicket.id, numericOffer);
      } else if (typeof repairCtx?.updateTicket === 'function') {
        await repairCtx.updateTicket(activeTicket.id, {
          proposedRate: numericOffer,
          negotiatedRate: numericOffer,
          status: 'Rate Negotiation Sent',
        });
      }
    } catch {
      // Local override keeps state updated
    }

    setFeedbackMsg(
      t(
        `Proposed rate ₹${numericOffer.toLocaleString(
          'en-IN'
        )} sent for token ${activeTicket.id}.`,
        `टोकन ${activeTicket.id} के लिए ₹${numericOffer.toLocaleString(
          'en-IN'
        )} का प्रस्ताव भेज दिया गया है।`
      )
    );
  };

  const handleAcceptRate = async () => {
    if (!activeTicket) return;
    const rateToConfirm = activeTicket.estimateAmount || 480;

    setCustomOverrides((prev) => ({
      ...prev,
      [activeTicket.id]: {
        ...(prev[activeTicket.id] || {}),
        rateConfirmed: true,
        status: 'Rate Confirmed · In Repair',
      },
    }));

    try {
      if (typeof repairCtx?.approveEstimate === 'function') {
        await repairCtx.approveEstimate(activeTicket.id);
      } else if (typeof repairCtx?.updateTicket === 'function') {
        await repairCtx.updateTicket(activeTicket.id, {
          estimateApproved: true,
          rateConfirmed: true,
          status: 'In Repair',
        });
      }
    } catch {
      // Local override keeps state updated
    }

    setFeedbackMsg(
      t(
        `Confirmed ₹${rateToConfirm.toLocaleString('en-IN')} for ${
          activeTicket.id
        }. Repair in progress.`,
        `${activeTicket.id} के लिए ₹${rateToConfirm.toLocaleString(
          'en-IN'
        )} की पुष्टि हो गई। रिपेयर जारी है।`
      )
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.maxContainer}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('Track Repair Status', 'रिपेयर स्टेटस ट्रैक करें')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {t(
              'Select a token to view new part notifications, timeline, and negotiate or confirm rates.',
              'नए पार्ट की सूचना, टाइमलाइन और रेट नेगोशिएशन के लिए टोकन चुनें।'
            )}
          </Text>
        </View>

        <View style={styles.masterDetailRow}>
          {/* Left Column: Search + Token List */}
          <View style={styles.leftCol}>
            <View
              style={[
                styles.searchCard,
                {
                  backgroundColor: isDark ? colors.card : '#FFFFFF',
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.smallLabel, { color: colors.text }]}>
                {t('Token ID or Mobile Number', 'टोकन ID या मोबाइल नंबर')}
              </Text>
              <View
                style={[
                  styles.searchInputWrap,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    borderColor: colors.border,
                  },
                ]}
              >
                <Search size={15} color={colors.textMuted} />
                <TextInput
                  value={searchText}
                  onChangeText={setSearchText}
                  placeholder="AE-4082 or 9876543210"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
              </View>
            </View>

            <View style={styles.tokenList}>
              {filteredTickets.map((tk) => {
                const isSelected = activeTicket?.id === tk.id;
                return (
                  <TouchableOpacity
                    key={tk.id}
                    onPress={() => setSelectedId(tk.id)}
                    activeOpacity={0.82}
                    style={[
                      styles.tokenCard,
                      {
                        backgroundColor: isDark ? colors.card : '#FFFFFF',
                        borderColor: isSelected ? '#2563EB' : colors.border,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}
                  >
                    <View style={styles.tokenCardTop}>
                      <Text
                        style={[
                          styles.tokenIdText,
                          { color: isSelected ? '#2563EB' : colors.text },
                        ]}
                      >
                        {tk.id}
                      </Text>
                      <View style={styles.statusChip}>
                        <Text style={styles.statusChipText}>{tk.status}</Text>
                      </View>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[styles.tokenDevice, { color: colors.text }]}
                    >
                      {tk.deviceModel}
                    </Text>
                    <Text
                      style={[styles.tokenSub, { color: colors.textMuted }]}
                    >
                      {`${tk.category.toUpperCase()} · Est. ₹${tk.estimateAmount.toLocaleString(
                        'en-IN'
                      )}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Right Column: Detail + New Part Alert + Rate Negotiation */}
          <View style={styles.rightCol}>
            {activeTicket ? (
              <View
                style={[
                  styles.detailCard,
                  {
                    backgroundColor: isDark ? colors.card : '#FFFFFF',
                    borderColor: colors.border,
                  },
                ]}
              >
                {/* Header */}
                <View
                  style={[
                    styles.detailHeader,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.badgeLine}>
                      <Text style={styles.tokenBadge}>{activeTicket.id}</Text>
                      <Text
                        style={[styles.customerMeta, { color: colors.textMuted }]}
                      >
                        {[activeTicket.customerName, activeTicket.phone]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </View>
                    <Text style={[styles.detailTitle, { color: colors.text }]}>
                      {activeTicket.deviceModel}
                    </Text>
                  </View>

                  <View style={styles.alertPill}>
                    <View style={styles.amberDot} />
                    <Text style={styles.alertPillText}>
                      {activeTicket.status}
                    </Text>
                  </View>
                </View>

                {/* New Part Notification Banner */}
                {Boolean(activeTicket.newPartName || activeTicket.newPartNote) && (
                  <View style={styles.newPartBanner}>
                    <AlertCircle size={18} color="#B45309" />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.newPartTitle}>
                        {t(
                          `New Part Notification: ${
                            activeTicket.newPartName || 'Spare Part'
                          }`,
                          `नया पार्ट अपडेट: ${
                            activeTicket.newPartName || 'स्पेयर पार्ट'
                          }`
                        )}
                      </Text>
                      <Text style={styles.newPartDesc}>
                        {activeTicket.newPartNote ||
                          t(
                            'New part added for repair.',
                            'रिपेयर के लिए नया पार्ट जोड़ा गया है।'
                          )}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Photo + Timeline */}
                <View style={styles.photoTimelineRow}>
                  <View style={styles.photoBox}>
                    <Text style={[styles.smallLabel, { color: colors.text }]}>
                      {t('Attached Item Photo', 'अटैच फोटो')}
                    </Text>
                    {Boolean(activeTicket.photoUri) ? (
                      <Image
                        source={{ uri: activeTicket.photoUri }}
                        style={styles.attachedImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <View
                        style={[
                          styles.attachedImg,
                          styles.noPhotoBox,
                          { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                        ]}
                      >
                        <Wrench size={24} color={colors.textMuted} />
                      </View>
                    )}
                  </View>

                  <View style={styles.timelineBox}>
                    <Text style={[styles.smallLabel, { color: colors.text }]}>
                      {t('Repair Timeline', 'रिपेयर टाइमलाइन')}
                    </Text>
                    <View style={styles.timelineList}>
                      <View style={styles.timelineItem}>
                        <View style={styles.blueDot} />
                        <View>
                          <Text
                            style={[styles.tlTitle, { color: colors.text }]}
                          >
                            {t('Token Generated', 'टोकन बना')}
                          </Text>
                          <Text
                            style={[styles.tlSub, { color: colors.textMuted }]}
                          >
                            {activeTicket.createdAt}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.timelineItem}>
                        <View style={styles.blueDot} />
                        <View>
                          <Text
                            style={[styles.tlTitle, { color: colors.text }]}
                          >
                            {t('Inspection & Part Check', 'जांच व पार्ट अपडेट')}
                          </Text>
                          <Text
                            style={[styles.tlSub, { color: colors.textMuted }]}
                          >
                            {activeTicket.issueDesc ||
                              t(
                                'Device inspected at counter',
                                'काउंटर पर जांच हुई'
                              )}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.timelineItem}>
                        <View
                          style={[
                            styles.blueDot,
                            {
                              backgroundColor: activeTicket.rateConfirmed
                                ? '#15803D'
                                : '#B45309',
                            },
                          ]}
                        />
                        <View>
                          <Text
                            style={[styles.tlTitle, { color: colors.text }]}
                          >
                            {activeTicket.rateConfirmed
                              ? t('Rate Confirmed', 'रेट की पुष्टि हो गई')
                              : t('Rate & Negotiation', 'रेट व नेगोशिएशन')}
                          </Text>
                          <Text
                            style={[styles.tlSub, { color: colors.textMuted }]}
                          >
                            {activeTicket.rateConfirmed
                              ? t('Work proceeding', 'काम आगे बढ़ रहा है')
                              : t(
                                  'Confirm estimate or send your rate',
                                  'अनुमान मानें या अपना रेट भेजें'
                                )}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Rate & Negotiation Box */}
                <View
                  style={[
                    styles.negBox,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.negTop}>
                    <View>
                      <Text style={[styles.negTitle, { color: colors.text }]}>
                        {t('Rate & Negotiation', 'रेट और नेगोशिएशन')}
                      </Text>
                      <Text style={[styles.negSub, { color: colors.textMuted }]}>
                        {t(
                          'Accept the shop estimate or send your proposed rate in ₹.',
                          'दुकान का रेट स्वीकार करें या अपना प्रस्तावित रेट (₹) भेजें।'
                        )}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.tlSub, { color: colors.textMuted }]}>
                        {t('Shop Estimate', 'दुकान का रेट')}
                      </Text>
                      <Text style={[styles.estAmount, { color: colors.text }]}>
                        ₹{activeTicket.estimateAmount.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.negActions}>
                    <View
                      style={[
                        styles.offerInputWrap,
                        {
                          backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.offerLbl, { color: colors.textMuted }]}
                      >
                        {t('Your Rate (₹)', 'आपका रेट (₹)')}
                      </Text>
                      <TextInput
                        value={offerInput}
                        onChangeText={setOfferInput}
                        keyboardType="numeric"
                        style={[styles.offerInput, { color: colors.text }]}
                      />
                    </View>

                    <TouchableOpacity
                      onPress={handleSendProposal}
                      activeOpacity={0.82}
                      style={styles.proposeBtn}
                    >
                      <Text style={styles.proposeBtnText}>
                        {t('Negotiate Rate', 'रेट भेजें')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handleAcceptRate}
                      activeOpacity={0.85}
                      style={styles.acceptBtn}
                    >
                      <Check size={15} color="#FFFFFF" />
                      <Text style={styles.acceptBtnText}>
                        {t(
                          `Confirm ₹${activeTicket.estimateAmount.toLocaleString(
                            'en-IN'
                          )}`,
                          `₹${activeTicket.estimateAmount.toLocaleString(
                            'en-IN'
                          )} पक्का करें`
                        )}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {Boolean(feedbackMsg) && (
                    <Text style={styles.feedbackText}>{feedbackMsg}</Text>
                  )}
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  maxContainer: {
    maxWidth: 1216,
    width: '100%',
    alignSelf: 'center',
    gap: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  masterDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 28,
    flexWrap: 'wrap',
  },
  leftCol: {
    width: 340,
    gap: 14,
  },
  rightCol: {
    flex: 1,
    minWidth: 420,
  },
  searchCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  smallLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
  },
  tokenList: {
    gap: 10,
  },
  tokenCard: {
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  tokenCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tokenIdText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusChip: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusChipText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '600',
  },
  tokenDevice: {
    fontSize: 15,
    fontWeight: '600',
  },
  tokenSub: {
    fontSize: 12,
  },
  detailCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    gap: 22,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    paddingBottom: 18,
    borderBottomWidth: 1,
  },
  badgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tokenBadge: {
    backgroundColor: '#E0E7FF',
    color: '#1E3A8A',
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  customerMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 8,
  },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  amberDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: '#B45309',
  },
  alertPillText: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '600',
  },
  newPartBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: 'rgba(254, 243, 199, 0.75)',
    borderColor: 'rgba(180, 83, 9, 0.35)',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  newPartTitle: {
    color: '#92400E',
    fontSize: 14,
    fontWeight: '700',
  },
  newPartDesc: {
    color: '#92400E',
    fontSize: 13,
  },
  photoTimelineRow: {
    flexDirection: 'row',
    gap: 24,
    flexWrap: 'wrap',
  },
  photoBox: {
    width: 240,
    gap: 8,
  },
  attachedImg: {
    width: '100%',
    height: 160,
    borderRadius: 14,
  },
  noPhotoBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineBox: {
    flex: 1,
    minWidth: 240,
    gap: 10,
  },
  timelineList: {
    gap: 14,
    paddingLeft: 6,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  blueDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#2563EB',
    marginTop: 4,
  },
  tlTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  tlSub: {
    fontSize: 12,
  },
  negBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  negTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  negTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  negSub: {
    fontSize: 13,
    marginTop: 2,
  },
  estAmount: {
    fontSize: 22,
    fontWeight: '800',
  },
  negActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  offerInputWrap: {
    flex: 1,
    minWidth: 180,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 42,
  },
  offerLbl: {
    fontSize: 12,
    fontWeight: '600',
  },
  offerInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  proposeBtn: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  proposeBtnText: {
    color: '#92400E',
    fontSize: 12.5,
    fontWeight: '700',
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#15803D',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  feedbackText: {
    color: '#15803D',
    fontSize: 12.5,
    fontWeight: '600',
  },
});