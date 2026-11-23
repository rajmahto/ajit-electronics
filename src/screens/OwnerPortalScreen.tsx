import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { LogOut, Inbox, Wrench, Package, Wallet } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS_CONFIG } from '../config/business.config';

export const OwnerPortalScreen: React.FC = () => {
  const { colors, ownerTab, setRoute, setIsOwnerAuthenticated } = useTheme();
  const { t } = useLanguage();

  const handleLogout = () => {
    setIsOwnerAuthenticated(false);
    setRoute('customer');
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>{BUSINESS_CONFIG.name}</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>{t('Owner Panel • Shared Account', 'ओनर पैनल • साझा खाता')}</Text>
        </View>
        <TouchableOpacity style={[styles.logoutBtn, { borderColor: colors.border }]} onPress={handleLogout}>
          <LogOut size={16} color="#DC2626" />
          <Text style={styles.logoutText}>{t('Logout', 'लॉगआउट')}</Text>
        </TouchableOpacity>
      </View>

      {ownerTab === 'requests' && (
        <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <View style={styles.row}>
            <Inbox size={22} color="#2563EB" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('Repair Requests & Appointments', 'रिपेयर रिक्वेस्ट व समय')}</Text>
          </View>
          <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
            {t('Review customer requests, check shop capacity & schedule appointment slots.', 'ग्राहक रिक्वेस्ट जांचें, क्षमता देखें और समय तय करें।')}
          </Text>
          <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert(t('Requests', 'रिक्वेस्ट'), t('Requests queue connects in next phase.', 'रिक्वेस्ट सूची अगले चरण में जुड़ेगी।'))}>
            <Text style={styles.actionText}>{t('Manage Requests', 'रिक्वेस्ट देखें')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {ownerTab === 'repairs' && (
        <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <View style={styles.row}>
            <Wrench size={22} color="#2563EB" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('Active Repairs & Estimates', 'चालू रिपेयर व एस्टीमेट')}</Text>
          </View>
          <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
            {t('Device intake, inspection, OTP estimate approval, parts used, quality check & delivery.', 'इनटेक, जांच, OTP एस्टीमेट, पार्ट्स उपयोग, क्वालिटी चेक और डिलीवरी।')}
          </Text>
          <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert(t('Repairs', 'रिपेयर'), t('Repair lifecycle connects in next phase.', 'रिपेयर वर्कफ्लो अगले चरण में जुड़ेगा।'))}>
            <Text style={styles.actionText}>{t('Open Repair Board', 'रिपेयर बोर्ड खोलें')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {ownerTab === 'store' && (
        <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <View style={styles.row}>
            <Package size={22} color="#059669" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('Inventory, Suppliers & Sales', 'स्टॉक, सप्लायर व बिक्री')}</Text>
          </View>
          <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
            {t('Spare parts & retail stock, supplier invoices, GST/Non-GST bills & returns.', 'पार्ट्स व प्रोडक्ट स्टॉक, सप्लायर बिल, GST बिलिंग और रिटर्न।')}
          </Text>
          <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert(t('Store & Stock', 'स्टोर व स्टॉक'), t('Inventory & POS connect in next phase.', 'इन्वेंटरी व बिलिंग अगले चरण में जुड़ेंगे।'))}>
            <Text style={styles.actionText}>{t('Open Store & Stock', 'स्टोर व स्टॉक खोलें')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {ownerTab === 'finance' && (
        <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <View style={styles.row}>
            <Wallet size={22} color="#D97706" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('Cash, UPI, Refunds & Reports', 'कैश, UPI, रिफंड व रिपोर्ट्स')}</Text>
          </View>
          <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
            {t('Physical cash/UPI payments, separate refund records, expenses, warranty & reports.', 'कैश/UPI पेमेंट, अलग रिफंड रिकॉर्ड, खर्च, वारंटी और रिपोर्ट्स।')}
          </Text>
          <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert(t('Finance', 'हिसाब'), t('Finance & reports connect in next phase.', 'हिसाब व रिपोर्ट्स अगले चरण में जुड़ेंगे।'))}>
            <Text style={styles.actionText}>{t('Open Finance & Reports', 'हिसाब व रिपोर्ट्स खोलें')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 16 },
  android: { elevation: 3 },
  default: { boxShadow: '0px 8px 20px rgba(15, 23, 42, 0.05)' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 115, gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderRadius: 24, borderWidth: 1.5, ...cardShadow },
  title: { fontSize: 19, fontWeight: '800' },
  sub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  logoutText: { color: '#DC2626', fontSize: 12, fontWeight: '700' },
  card: { padding: 22, borderRadius: 24, borderWidth: 1.5, gap: 12, ...cardShadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  cardDesc: { fontSize: 13, lineHeight: 19 },
  actionBtn: { backgroundColor: '#2563EB', paddingVertical: 13, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  actionText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
});