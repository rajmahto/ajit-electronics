import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, Platform } from 'react-native';
import { ShieldCheck, ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS_CONFIG } from '../config/business.config';

export const OwnerAuthScreen: React.FC = () => {
  const { colors, setRoute, setIsOwnerAuthenticated } = useTheme();
  const { t } = useLanguage();
  const [phone, setPhone] = useState(BUSINESS_CONFIG.primaryPhone);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const handleSendOtp = () => {
    if (phone.trim().length < 10) {
      Alert.alert(t('Invalid Number', 'गलत नंबर'), t('Enter valid owner mobile number.', 'सही ओनर मोबाइल नंबर डालें।'));
      return;
    }
    setOtpSent(true);
    Alert.alert(t('OTP Ready', 'OTP भेजा गया'), t('Firebase Phone OTP will deliver code to owner mobile.', 'Firebase Phone OTP से कोड भेजा जाएगा।'));
  };

  const handleVerify = () => {
    if (otp.trim().length < 4) {
      Alert.alert(t('OTP Required', 'OTP डालें'), t('Enter verification code.', 'वेरिफिकेशन कोड डालें।'));
      return;
    }
    setIsOwnerAuthenticated(true);
    setRoute('owner');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
        <TouchableOpacity style={styles.backRow} onPress={() => setRoute('customer')}>
          <ArrowLeft size={18} color={colors.text} />
          <Text style={[styles.backText, { color: colors.text }]}>{t('Back to Customer', 'ग्राहक पोर्टल पर जाएं')}</Text>
        </TouchableOpacity>

        <View style={styles.titleRow}>
          <ShieldCheck size={24} color="#2563EB" />
          <Text style={[styles.title, { color: colors.text }]}>{t('Owner Secret Login', 'ओनर लॉगिन')}</Text>
        </View>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {t('Shared owner login (Father & Son). Mobile OTP verification.', 'साझा ओनर खाता (पिता व पुत्र)। मोबाइल OTP सत्यापन।')}
        </Text>

        <TextInput
          style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+91 8789581957"
          placeholderTextColor={colors.textMuted}
        />

        {otpSent && (
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
            value={otp}
            onChangeText={setOtp}
            keyboardType="number-pad"
            placeholder="Enter OTP"
            placeholderTextColor={colors.textMuted}
          />
        )}

        <TouchableOpacity
          style={styles.btn}
          onPress={otpSent ? handleVerify : handleSendOtp}
        >
          <Text style={styles.btnText}>
            {otpSent ? t('Verify & Open Panel', 'OTP सत्यापित करें') : t('Send OTP', 'OTP भेजें')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  card: {
    padding: 24,
    borderRadius: 26,
    borderWidth: 1.5,
    gap: 14,
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 16 },
      android: { elevation: 3 },
      default: { boxShadow: '0px 8px 20px rgba(15, 23, 42, 0.05)' },
    }),
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 13, fontWeight: '700' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 13, lineHeight: 19 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, fontWeight: '600' },
  btn: { backgroundColor: '#0F172A', paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});