import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { Lock, ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const OWNER_PIN = '1234';

export const OwnerAuthPage: React.FC = () => {
  const { colors, setRoute, setIsOwnerAuthenticated, setOwnerTab } = useTheme();
  const { t } = useLanguage();
  const [pin, setPin] = useState('');

  const handleLogin = () => {
    if (pin.trim() === OWNER_PIN) {
      setIsOwnerAuthenticated(true);
      setOwnerTab('requests');
      setPin('');
      setRoute('owner');
    } else {
      Alert.alert(
        t('Incorrect PIN', 'गलत PIN'),
        t('Please enter the valid owner PIN.', 'कृपया सही ओनर PIN दर्ज करें।')
      );
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TouchableOpacity
        style={[styles.backBtn, { borderColor: colors.border }]}
        onPress={() => setRoute('customer')}
      >
        <ArrowLeft size={18} color={colors.text} />
        <Text style={[styles.backText, { color: colors.text }]}>
          {t('Back', 'वापस')}
        </Text>
      </TouchableOpacity>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.iconWrap}>
          <Lock size={24} color="#2563EB" />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          {t('Owner Access', 'ओनर लॉगिन')}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {t('Enter PIN to manage requests, repairs & inventory.', 'रिक्वेस्ट, रिपेयर और इन्वेंट्री संभालने के लिए PIN डालें।')}
        </Text>

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder="••••"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={6}
          value={pin}
          onChangeText={setPin}
        />

        <TouchableOpacity style={styles.btn} onPress={handleLogin} activeOpacity={0.85}>
          <Text style={styles.btnText}>{t('Unlock Owner Portal', 'पोर्टल खोलें')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
  },
  android: { elevation: 3 },
  default: { boxShadow: '0px 10px 24px rgba(9, 13, 22, 0.06)' },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  backBtn: {
    position: 'absolute',
    top: 56,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  backText: { fontSize: 13, fontWeight: '700' },
  card: {
    padding: 24,
    borderRadius: 26,
    borderWidth: 1,
    gap: 14,
    ...cardShadow,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 13, lineHeight: 19 },
  input: {
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
  },
  btn: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});