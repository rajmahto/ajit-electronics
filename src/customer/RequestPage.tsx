import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, CheckCircle2, X } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useRepair } from '../context/RepairContext';

const ITEM_TYPES = [
  { id: 'fan', en: 'Fan', hi: 'पंखा' },
  { id: 'lighting', en: 'Light / LED', hi: 'लाइट / LED' },
  { id: 'wiring', en: 'Switch / Wire', hi: 'स्विच / वायर' },
  { id: 'appliance', en: 'Appliance', hi: 'उपकरण' },
  { id: 'inverter', en: 'Inverter / UPS', hi: 'इन्वर्टर' },
  { id: 'other', en: 'Other', hi: 'अन्य' },
];

export const RequestPage: React.FC = () => {
  const { t } = useLanguage();
  const { colors, setRepairTab, isShopOpen } = useTheme();
  const { submitRequest } = useRepair();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedType, setSelectedType] = useState('fan');
  const [photoUri, setPhotoUri] = useState<string>('');
  const [note, setNote] = useState('');

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('Permission Needed', 'अनुमति आवश्यक है'),
        t('Please allow gallery access to upload item photo.', 'फोटो चुनने के लिए गैलरी की अनुमति दें।')
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('Permission Needed', 'अनुमति आवश्यक है'),
        t('Please allow camera access to click item photo.', 'फोटो लेने के लिए कैमरे की अनुमति दें।')
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSubmit = () => {
    if (!isShopOpen) {
      Alert.alert(
        t('Shop is Closed', 'दुकान बंद है'),
        t(
          'New repair requests cannot be submitted while the shop is closed.',
          'दुकान बंद होने पर नई रिपेयर रिक्वेस्ट नहीं भेजी जा सकती।'
        )
      );
      return;
    }

    if (!customerName.trim()) {
      Alert.alert(
        t('Name Required', 'नाम ज़रूरी है'),
        t('Please enter your name.', 'कृपया अपना नाम दर्ज करें।')
      );
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      Alert.alert(
        t('Valid Mobile Required', 'सही नंबर डालें'),
        t('Please enter a 10-digit mobile number.', 'कृपया 10 अंकों का मोबाइल नंबर डालें।')
      );
      return;
    }

    if (!photoUri) {
      Alert.alert(
        t('Photo Required', 'फोटो ज़रूरी है'),
        t('Please upload a photo of the item before submitting.', 'रिक्वेस्ट भेजने से पहले सामान की फोटो अपलोड करें।')
      );
      return;
    }

    const typeLabel = ITEM_TYPES.find((i) => i.id === selectedType)?.en || 'Item';
    const created = submitRequest({
      customerName,
      phone,
      itemType: typeLabel,
      photoUri,
      note,
    });

    setCustomerName('');
    setPhone('');
    setPhotoUri('');
    setNote('');

    Alert.alert(
      t('Request Sent', 'रिक्वेस्ट भेजी गई'),
      `${t('Token:', 'टोकन:')} ${created.token}\n${t(
        'Once accepted by the shop, it will show in Status.',
        'दुकान से स्वीकार होते ही यह स्टेटस पेज में दिखेगा।'
      )}`,
      [
        {
          text: t('Go to Status', 'स्टेटस देखें'),
          onPress: () => setRepairTab('status'),
        },
      ]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerBlock}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>
          {t('Repair Request', 'रिपेयर रिक्वेस्ट')}
        </Text>
        <Text style={[styles.pageSub, { color: colors.textMuted }]}>
          {t(
            'Enter name, phone, item & photo so the shop can inspect.',
            'नाम, नंबर, सामान और फोटो भेजें ताकि दुकान से जांच हो सके।'
          )}
        </Text>
      </View>

      {!isShopOpen && (
        <View style={styles.closedAlertBox}>
          <View style={styles.redDot} />
          <Text style={styles.closedAlertText}>
            {t(
              'Shop is currently CLOSED. Repair requests are paused.',
              'दुकान अभी बंद है। रिपेयर रिक्वेस्ट अस्थायी रूप से बंद हैं।'
            )}
          </Text>
        </View>
      )}

      {/* Step 1: Item Type */}
      <View
        style={[
          styles.glassBox,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Text style={[styles.label, { color: colors.text }]}>
          {t('1. Item Type', '1. सामान का प्रकार')}
        </Text>
        <View style={styles.chipsWrap}>
          {ITEM_TYPES.map((item) => {
            const active = selectedType === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.chip,
                  { borderColor: colors.border },
                  active && styles.chipActive,
                ]}
                onPress={() => setSelectedType(item.id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {t(item.en, item.hi)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Step 2: Mandatory Photo Upload */}
      <View
        style={[
          styles.glassBox,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: colors.text }]}>
            {t('2. Item Photo (Required)', '2. सामान की फोटो (ज़रूरी)')}
          </Text>
          {photoUri ? <CheckCircle2 size={16} color="#2563EB" /> : null}
        </View>

        {photoUri ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: photoUri }} style={styles.previewImage} />
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => setPhotoUri('')}
            >
              <X size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.photoActions}>
            <TouchableOpacity
              style={[styles.photoBtn, { borderColor: colors.border }]}
              onPress={takePhoto}
              activeOpacity={0.8}
            >
              <Camera size={20} color="#2563EB" />
              <Text style={[styles.photoBtnText, { color: colors.text }]}>
                {t('Camera', 'कैमरा')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoBtn, { borderColor: colors.border }]}
              onPress={pickFromGallery}
              activeOpacity={0.8}
            >
              <ImageIcon size={20} color="#2563EB" />
              <Text style={[styles.photoBtnText, { color: colors.text }]}>
                {t('Gallery', 'गैलरी')}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Step 3: Name, Phone & Short Note */}
      <View
        style={[
          styles.glassBox,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Text style={[styles.label, { color: colors.text }]}>
          {t('3. Your Name', '3. आपका नाम')}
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
          placeholder={t('Enter full name', 'पूरा नाम लिखें')}
          placeholderTextColor={colors.textMuted}
          value={customerName}
          onChangeText={setCustomerName}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 6 }]}>
          {t('Mobile Number', 'मोबाइल नंबर')}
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
          placeholder="10-digit mobile number"
          placeholderTextColor={colors.textMuted}
          keyboardType="phone-pad"
          maxLength={15}
          value={phone}
          onChangeText={setPhone}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 6 }]}>
          {t('Short Note (Optional)', 'छोटा विवरण (ऐच्छिक)')}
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
          placeholder={t('e.g. Not starting, spark...', 'उदा. चालू नहीं हो रहा, स्पार्क...')}
          placeholderTextColor={colors.textMuted}
          value={note}
          onChangeText={setNote}
        />
      </View>

      <TouchableOpacity
        style={[
          styles.submitBtn,
          { backgroundColor: isShopOpen ? '#2563EB' : '#DC2626' },
        ]}
        onPress={handleSubmit}
        activeOpacity={0.85}
      >
        <Text style={styles.submitText}>
          {isShopOpen
            ? t('Send Repair Request', 'रिक्वेस्ट भेजें')
            : t('Shop Closed • Cannot Send', 'दुकान बंद है • रिक्वेस्ट नहीं होगी')}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0px 8px 20px rgba(9, 13, 22, 0.05)',
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 120,
    gap: 20,
  },
  headerBlock: { gap: 6 },
  pageTitle: { fontSize: 22, fontWeight: '800' },
  pageSub: { fontSize: 13, lineHeight: 19 },
  closedAlertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DC2626',
    backgroundColor: 'rgba(220, 38, 38, 0.10)',
  },
  redDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#DC2626',
  },
  closedAlertText: {
    flex: 1,
    color: '#DC2626',
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  glassBox: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    gap: 14,
    ...cardShadow,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: { fontSize: 14, fontWeight: '700' },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  chipText: { fontSize: 12.5, fontWeight: '700' },
  photoActions: {
    flexDirection: 'row',
    gap: 12,
  },
  photoBtn: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoBtnText: { fontSize: 13, fontWeight: '700' },
  previewWrap: {
    position: 'relative',
    borderRadius: 18,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 18,
  },
  removeBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(9, 13, 22, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '600',
  },
  submitBtn: {
    paddingVertical: 16,
    borderRadius: 20,
    alignItems: 'center',
    ...cardShadow,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});