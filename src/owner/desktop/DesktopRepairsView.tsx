import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, Alert } from 'react-native';
import { Wrench, Check, Phone, Hash, Plus } from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useRepair } from '../../context/RepairContext';
import {
  SaasPalette,
  SaasCard,
  SaasPill,
  SaasButton,
  SaasField,
} from '../../components/SaasPrimitives';

export const DesktopRepairsView: React.FC<{ palette: SaasPalette }> = ({
  palette,
}) => {
  const { t } = useLanguage();
  const {
    pendingRequests,
    acceptedRequests,
    acceptRequest,
    submitRepairRequest,
  } = useRepair() as {
    pendingRequests: any[];
    acceptedRequests: any[];
    acceptRequest: (id: string) => void;
    submitRepairRequest?: (data: {
      customerName: string;
      phone: string;
      itemType: string;
      issue?: string;
      photoUri?: string;
    }) => any;
  };

  const [custName, setCustName] = useState('');
  const [phone, setPhone] = useState('');
  const [itemType, setItemType] = useState('');
  const [issue, setIssue] = useState('');

  const handleCreateRepair = () => {
    if (!custName.trim() || !phone.trim() || !itemType.trim()) {
      Alert.alert(
        t('Missing Details', 'जानकारी अधूरी है'),
        t(
          'Enter customer name, phone and item/appliance.',
          'ग्राहक का नाम, फ़ोन और सामान/उपकरण लिखें।'
        )
      );
      return;
    }

    if (typeof submitRepairRequest === 'function') {
      submitRepairRequest({
        customerName: custName.trim(),
        phone: phone.trim(),
        itemType: itemType.trim(),
        issue: issue.trim(),
      });
      setCustName('');
      setPhone('');
      setItemType('');
      setIssue('');
      Alert.alert(
        t('Repair Entry Added', 'रिपेयर एंट्री दर्ज हुई'),
        t('Added to pending repair queue.', 'पेंडिंग रिपेयर सूची में जुड़ गया।')
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Summary Cards */}
      <View style={styles.kpiRow}>
        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Pending Requests', 'पेंडिंग रिक्वेस्ट')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.warning }]}>
            {pendingRequests.length}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.kpiCard}>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t('Accepted Repairs', 'स्वीकृत रिपेयर')}
          </Text>
          <Text style={[styles.kpiVal, { color: palette.success }]}>
            {acceptedRequests.length}
          </Text>
        </SaasCard>
      </View>

      {/* Walk-In Repair Entry Form */}
      {typeof submitRepairRequest === 'function' && (
        <SaasCard palette={palette}>
          <View style={styles.titleRow}>
            <Plus size={18} color={palette.blue} />
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('New Repair Entry', 'नई रिपेयर एंट्री')}
            </Text>
          </View>

          <View style={styles.formRow}>
            <SaasField
              label={t('Customer Name', 'ग्राहक का नाम')}
              placeholder={t('Enter name', 'नाम लिखें')}
              value={custName}
              onChangeText={setCustName}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 160 }}
              required
            />
            <SaasField
              label={t('Phone', 'फ़ोन नंबर')}
              placeholder="+91 98..."
              value={phone}
              onChangeText={setPhone}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 150 }}
              required
            />
            <SaasField
              label={t('Item / Appliance', 'सामान / उपकरण')}
              placeholder={t('e.g. Ceiling Fan, Iron', 'जैसे सीलिंग फैन, आयरन')}
              value={itemType}
              onChangeText={setItemType}
              palette={palette}
              containerStyle={{ flex: 1.2, minWidth: 180 }}
              required
            />
            <SaasField
              label={t('Problem / Notes', 'समस्या / नोट')}
              placeholder={t('Optional issue details', 'समस्या का विवरण')}
              value={issue}
              onChangeText={setIssue}
              palette={palette}
              containerStyle={{ flex: 1.2, minWidth: 180 }}
            />
            <SaasButton
              title={t('Add Repair', 'रिपेयर जोड़ें')}
              icon={<Plus size={16} color="#FFFFFF" />}
              onPress={handleCreateRepair}
              palette={palette}
            />
          </View>
        </SaasCard>
      )}

      {/* Two-Column Pending & Accepted Queue */}
      <View style={styles.twoCol}>
        <SaasCard palette={palette} style={styles.colCard}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Wrench size={18} color={palette.warning} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('Pending Requests', 'पेंडिंग रिक्वेस्ट')} ({pendingRequests.length})
              </Text>
            </View>
            <SaasPill
              label={t('Action Needed', 'कार्रवाई बाकी')}
              tone="orange"
              palette={palette}
            />
          </View>

          {pendingRequests.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.metaText, { color: palette.muted }]}>
                {t(
                  'No pending repair requests right now.',
                  'अभी कोई पेंडिंग रिपेयर रिक्वेस्ट नहीं है।'
                )}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {pendingRequests.map((req) => (
                <View
                  key={req.id}
                  style={[
                    styles.itemBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.itemTop}>
                    <View style={{ gap: 3 }}>
                      <View style={styles.titleRow}>
                        <Hash size={14} color={palette.blue} />
                        <Text style={[styles.tokenText, { color: palette.blue }]}>
                          {req.token}
                        </Text>
                        <Text style={[styles.customerName, { color: palette.text }]}>
                          • {req.customerName}
                        </Text>
                      </View>

                      <Text style={[styles.deviceText, { color: palette.text }]}>
                        {req.itemType}
                      </Text>

                      <View style={styles.titleRow}>
                        <Phone size={13} color={palette.muted} />
                        <Text style={[styles.metaText, { color: palette.muted }]}>
                          {req.phone}
                        </Text>
                      </View>
                    </View>

                    <SaasPill
                      label={t('Pending', 'पेंडिंग')}
                      tone="orange"
                      palette={palette}
                    />
                  </View>

                  {req.photoUri ? (
                    <Image
                      source={{ uri: req.photoUri }}
                      style={styles.repairPhoto}
                      resizeMode="cover"
                    />
                  ) : null}

                  <SaasButton
                    title={t('Accept Request', 'रिक्वेस्ट स्वीकारें')}
                    icon={<Check size={16} color="#FFFFFF" />}
                    onPress={() => acceptRequest(req.id)}
                    palette={palette}
                  />
                </View>
              ))}
            </View>
          )}
        </SaasCard>

        <SaasCard palette={palette} style={styles.colCard}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Wrench size={18} color={palette.success} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {t('Accepted Repairs', 'स्वीकृत रिपेयर')} ({acceptedRequests.length})
              </Text>
            </View>
            <SaasPill
              label={t('Accepted', 'स्वीकृत')}
              tone="green"
              palette={palette}
            />
          </View>

          {acceptedRequests.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.metaText, { color: palette.muted }]}>
                {t(
                  'No accepted repair jobs yet.',
                  'अभी कोई स्वीकृत रिपेयर कार्य नहीं है।'
                )}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {acceptedRequests.map((req) => (
                <View
                  key={req.id}
                  style={[
                    styles.itemBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.itemTop}>
                    <View style={{ gap: 3 }}>
                      <View style={styles.titleRow}>
                        <Hash size={14} color={palette.blue} />
                        <Text style={[styles.tokenText, { color: palette.blue }]}>
                          {req.token}
                        </Text>
                        <Text style={[styles.customerName, { color: palette.text }]}>
                          • {req.customerName}
                        </Text>
                      </View>

                      <Text style={[styles.deviceText, { color: palette.text }]}>
                        {req.itemType}
                      </Text>

                      <View style={styles.titleRow}>
                        <Phone size={13} color={palette.muted} />
                        <Text style={[styles.metaText, { color: palette.muted }]}>
                          {req.phone}
                        </Text>
                      </View>
                    </View>

                    <SaasPill
                      label={t('Accepted', 'स्वीकृत')}
                      tone="green"
                      palette={palette}
                    />
                  </View>

                  {req.photoUri ? (
                    <Image
                      source={{ uri: req.photoUri }}
                      style={styles.repairPhoto}
                      resizeMode="cover"
                    />
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </SaasCard>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 20 },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kpiCard: { flex: 1, minWidth: 200, padding: 16, gap: 4 },
  kpiLabel: { fontSize: 12, fontWeight: '600' },
  kpiVal: { fontSize: 22, fontWeight: '800' },
  formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  colCard: { flex: 1, minWidth: 360 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  emptyBox: { padding: 18, borderRadius: 12, borderWidth: 1 },
  itemBox: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  tokenText: { fontSize: 12.5, fontWeight: '800' },
  customerName: { fontSize: 13.5, fontWeight: '700' },
  deviceText: { fontSize: 13, fontWeight: '600' },
  metaText: { fontSize: 12 },
  repairPhoto: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: '#0F172A',
  },
});