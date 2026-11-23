import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { Check, LogOut } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useRepair } from '../context/RepairContext';

export const RequestsPage: React.FC = () => {
  const { t } = useLanguage();
  const { colors, setRoute, setIsOwnerAuthenticated } = useTheme();
  const { pendingRequests, acceptedRequests, acceptRequest } = useRepair();
  const [section, setSection] = useState<'pending' | 'accepted'>('pending');

  const handleLogout = () => {
    setIsOwnerAuthenticated(false);
    setRoute('customer');
  };

  const list = section === 'pending' ? pendingRequests : acceptedRequests;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topHeader}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('Repairs & Requests', 'रिपेयर व रिक्वेस्ट')}
          </Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {t('Incoming requests & accepted repairs in one place.', 'नई रिक्वेस्ट और स्वीकृत रिपेयर एक ही जगह।')}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: colors.border }]}
          onPress={handleLogout}
        >
          <LogOut size={16} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Switch: Pending | Accepted */}
      <View style={styles.switchRow}>
        <TouchableOpacity
          style={[
            styles.switchBtn,
            { borderColor: colors.border },
            section === 'pending' && styles.activeSwitch,
          ]}
          onPress={() => setSection('pending')}
        >
          <Text
            style={[
              styles.switchLabel,
              { color: section === 'pending' ? '#FFFFFF' : colors.text },
            ]}
          >
            {t('Pending', 'पेंडिंग')} ({pendingRequests.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.switchBtn,
            { borderColor: colors.border },
            section === 'accepted' && styles.activeSwitch,
          ]}
          onPress={() => setSection('accepted')}
        >
          <Text
            style={[
              styles.switchLabel,
              { color: section === 'accepted' ? '#FFFFFF' : colors.text },
            ]}
          >
            {t('Accepted', 'स्वीकृत')} ({acceptedRequests.length})
          </Text>
        </TouchableOpacity>
      </View>

      {list.length === 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {section === 'pending'
              ? t('No pending requests.', 'कोई पेंडिंग रिक्वेस्ट नहीं है।')
              : t('No accepted repairs yet.', 'अभी कोई स्वीकृत रिपेयर नहीं है।')}
          </Text>
        </View>
      ) : (
        <View style={styles.listGap}>
          {list.map((req) => (
            <View
              key={req.id}
              style={[
                styles.card,
                { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.token}>{req.token}</Text>
                <Text style={[styles.timeText, { color: colors.textMuted }]}>{req.createdAt}</Text>
              </View>

              <Text style={[styles.nameText, { color: colors.text }]}>{req.customerName}</Text>
              <Text style={[styles.metaText, { color: colors.textMuted }]}>
                {req.itemType} • {req.phone}
              </Text>

              {req.note ? (
                <Text style={[styles.noteText, { color: colors.text }]}>{req.note}</Text>
              ) : null}

              {req.photoUri ? (
                <Image source={{ uri: req.photoUri }} style={styles.photo} resizeMode="cover" />
              ) : null}

              {section === 'pending' && (
                <TouchableOpacity
                  style={styles.acceptBtn}
                  onPress={() => acceptRequest(req.id)}
                >
                  <Check size={16} color="#FFFFFF" />
                  <Text style={styles.acceptLabel}>
                    {t('Accept Request', 'रिक्वेस्ट स्वीकारें')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: { shadowColor: '#090D16', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.05, shadowRadius: 16 },
  android: { elevation: 2 },
  default: { boxShadow: '0px 8px 20px rgba(9, 13, 22, 0.05)' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { paddingHorizontal: 20, paddingTop: 58, paddingBottom: 124, gap: 18 },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 21, fontWeight: '800' },
  sub: { fontSize: 12.5, marginTop: 2 },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: { flexDirection: 'row', gap: 10 },
  switchBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  activeSwitch: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  switchLabel: { fontSize: 13, fontWeight: '800' },
  listGap: { gap: 16 },
  card: { padding: 20, borderRadius: 24, borderWidth: 1, gap: 8, ...cardShadow },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  token: { fontSize: 14, fontWeight: '800', color: '#2563EB' },
  timeText: { fontSize: 12 },
  nameText: { fontSize: 17, fontWeight: '800' },
  metaText: { fontSize: 13, fontWeight: '600' },
  noteText: { fontSize: 13, lineHeight: 18 },
  photo: { width: '100%', height: 175, borderRadius: 16, marginTop: 6 },
  acceptBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  acceptLabel: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  emptyText: { fontSize: 13, textAlign: 'center', paddingVertical: 12 },
});