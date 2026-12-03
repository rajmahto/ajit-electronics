import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Droplets,
  Fan,
  ImagePlus,
  PlugZap,
  Wrench,
  X,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import * as RepairCtx from '../../context/RepairContext';
import type { CustomerTabKey, RepairTicketItem } from './types/customer.types';

interface Props {
  initialCategory?: string;
  onBack?: () => void;
  onTokenGenerated?: (token: RepairTicketItem) => void;
  onSubmittedToStatus?: (tokenId: string, nextPage?: CustomerTabKey) => void;
}

const CATEGORIES = [
  { id: 'fan', labelEn: 'Fan', labelHi: 'पंखा', Icon: Fan },
  { id: 'pump', labelEn: 'Pump', labelHi: 'पंप / मोटर', Icon: Droplets },
  {
    id: 'appliances',
    labelEn: 'Appliances',
    labelHi: 'उपकरण',
    Icon: PlugZap,
  },
  { id: 'others', labelEn: 'Others', labelHi: 'अन्य', Icon: Wrench },
];

const QUICK_FAULTS = [
  { en: 'Slow / not spinning', hi: 'धीमा / घूम नहीं रहा' },
  { en: 'No water / low pressure', hi: 'पानी नहीं / प्रेशर कम' },
  { en: 'No power / tripping', hi: 'पावर नहीं / ट्रिप हो रहा' },
  { en: 'Noise / vibration / burn smell', hi: 'आवाज़ / वाइब्रेशन / जलने की गंध' },
];

export const RequestPage: React.FC<Props> = ({
  initialCategory = 'fan',
  onBack,
  onTokenGenerated,
  onSubmittedToStatus,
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

  const normalizedInitial = ['fan', 'pump', 'appliances', 'others'].includes(
    String(initialCategory || '').toLowerCase()
  )
    ? String(initialCategory).toLowerCase()
    : 'fan';

  const [category, setCategory] = useState(normalizedInitial);
  const [deviceModel, setDeviceModel] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const nextCat = String(initialCategory || '').toLowerCase();
    if (['fan', 'pump', 'appliances', 'others'].includes(nextCat)) {
      setCategory(nextCat);
    }
  }, [initialCategory]);

  const appendFaultTag = (tagText: string) => {
    setIssueDesc((prev) => {
      const cleanPrev = prev.trim();
      if (!cleanPrev) return tagText;
      if (cleanPrev.toLowerCase().includes(tagText.toLowerCase())) return prev;
      return `${cleanPrev}, ${tagText}`;
    });
  };

  const handlePickPhoto = async (useCamera: boolean) => {
    try {
      // Dynamic import so TypeScript compiles even if expo-image-picker isn't installed yet
      const ImagePicker: any = await import('expo-image-picker');

      if (useCamera && typeof ImagePicker.requestCameraPermissionsAsync === 'function') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (perm?.status !== 'granted') {
          Alert.alert(
            t('Camera permission needed', 'कैमरा परमिशन ज़रूरी है'),
            t('Please allow camera access to take a photo.', 'फोटो लेने के लिए कैमरा परमिशन दें।')
          );
          return;
        }
      } else if (!useCamera && typeof ImagePicker.requestMediaLibraryPermissionsAsync === 'function') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (perm?.status !== 'granted') {
          Alert.alert(
            t('Gallery permission needed', 'गैलरी परमिशन ज़रूरी है'),
            t('Please allow photo access to select a photo.', 'फोटो चुनने के लिए परमिशन दें।')
          );
          return;
        }
      }

      const pickerOptions: any = {
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.75,
      };

      const result: any = useCamera
        ? await ImagePicker.launchCameraAsync(pickerOptions)
        : await ImagePicker.launchImageLibraryAsync(pickerOptions);

      const pickedUri = result?.assets?.[0]?.uri || result?.uri;
      if (!result?.canceled && pickedUri) {
        setPhotoUri(String(pickedUri));
      }
    } catch {
      Alert.alert(
        t('Photo picker unavailable', 'फोटो पिकर उपलब्ध नहीं है'),
        t(
          'Install expo-image-picker (`npx expo install expo-image-picker`) to upload photos.',
          'फोटो अपलोड के लिए expo-image-picker इंस्टॉल करें।'
        )
      );
    }
  };

  const handleSubmit = async () => {
    if (!photoUri.trim()) {
      Alert.alert(
        t('Photo is mandatory', 'फोटो अपलोड ज़रूरी है'),
        t(
          'Please take or upload a photo of the item before generating a token.',
          'टोकन बनाने से पहले आइटम की फोटो लेना या अपलोड करना ज़रूरी है।'
        )
      );
      return;
    }

    if (!deviceModel.trim()) {
      Alert.alert(
        t('Item / model required', 'आइटम या मॉडल लिखें'),
        t(
          'Please enter the fan, pump, or appliance brand/model.',
          'कृपया पंखा, पंप या उपकरण का नाम/मॉडल लिखें।'
        )
      );
      return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      Alert.alert(
        t('Valid phone required', 'सही मोबाइल नंबर लिखें'),
        t(
          'Please enter a 10-digit mobile number.',
          'कृपया 10 अंकों का मोबाइल नंबर लिखें।'
        )
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const tokenId = `AE-${Math.floor(1000 + Math.random() * 9000)}`;
      const newTicket: RepairTicketItem = {
        id: tokenId,
        customerName: customerName.trim() || t('Walk-in customer', 'ग्राहक'),
        phone: digitsOnly.slice(-10),
        category,
        deviceModel: deviceModel.trim(),
        issueDesc: issueDesc.trim() || t('Repair check', 'रिपेयर जांच'),
        photoUri: photoUri.trim(),
        status: 'TOKEN_ISSUED',
        createdAt: new Date().toISOString(),
      };

      const addFn = ctxValue?.addTicket || ctxValue?.createTicket;
      if (typeof addFn === 'function') {
        await addFn(newTicket);
      }

      if (onTokenGenerated) {
        onTokenGenerated(newTicket);
      }

      setDeviceModel('');
      setIssueDesc('');
      setPhotoUri('');

      if (onSubmittedToStatus) {
        onSubmittedToStatus(tokenId, 'status');
      } else {
        Alert.alert(t('Token created', 'टोकन बन गया'), `${tokenId}`);
      }
    } catch {
      Alert.alert(
        t('Could not create token', 'टोकन नहीं बन सका'),
        t('Please try again.', 'कृपया दोबारा कोशिश करें।')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          {onBack && (
            <TouchableOpacity
              onPress={onBack}
              activeOpacity={0.75}
              style={[
                styles.backBtn,
                {
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  borderColor: colors.border,
                },
              ]}
            >
              <ArrowLeft size={18} color={colors.text} />
            </TouchableOpacity>
          )}
          <Text style={[styles.heading, { color: colors.text }]}>
            {t('Book token', 'टोकन बुक करें')}
          </Text>
        </View>

        {/* Main Focus Categories: Fan, Pump, Appliances, Others */}
        <View style={styles.block}>
          <Text style={[styles.label, { color: colors.text }]}>
            {t('Category', 'कैटेगरी')}
          </Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => {
              const Icon = cat.Icon;
              const isSelected = category === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setCategory(cat.id)}
                  activeOpacity={0.82}
                  style={[
                    styles.catCard,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(37, 99, 235, 0.2)'
                          : '#EFF6FF'
                        : isDark
                        ? colors.card
                        : '#FFFFFF',
                      borderColor: isSelected ? '#2563EB' : colors.border,
                    },
                  ]}
                >
                  <Icon
                    size={18}
                    color={isSelected ? '#2563EB' : colors.textMuted}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.catTitle,
                      { color: isSelected ? '#2563EB' : colors.text },
                    ]}
                  >
                    {t(cat.labelEn, cat.labelHi)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Mandatory Photo Upload */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: isDark ? colors.card : '#FFFFFF',
              borderColor: photoUri ? colors.border : '#2563EB',
            },
          ]}
        >
          <View style={styles.photoHeaderRow}>
            <Text style={[styles.label, { color: colors.text }]}>
              {t('Item photo (Required)', 'आइटम की फोटो (अनिवार्य)')} *
            </Text>
            {Boolean(photoUri) && (
              <TouchableOpacity
                onPress={() => setPhotoUri('')}
                activeOpacity={0.75}
                style={styles.removePhotoBtn}
              >
                <X size={14} color="#BA1A1A" />
                <Text style={styles.removePhotoText}>
                  {t('Remove', 'हटाएं')}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={styles.previewImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.photoButtonsRow}>
              <TouchableOpacity
                onPress={() => handlePickPhoto(true)}
                activeOpacity={0.82}
                style={[
                  styles.photoActionBtn,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    borderColor: colors.border,
                  },
                ]}
              >
                <Camera size={17} color="#2563EB" />
                <Text style={[styles.photoActionText, { color: colors.text }]}>
                  {t('Camera', 'कैमरा')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handlePickPhoto(false)}
                activeOpacity={0.82}
                style={[
                  styles.photoActionBtn,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    borderColor: colors.border,
                  },
                ]}
              >
                <ImagePlus size={17} color="#2563EB" />
                <Text style={[styles.photoActionText, { color: colors.text }]}>
                  {t('Gallery', 'गैलरी')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Form Fields */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: isDark ? colors.card : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.text }]}>
            {t('Item brand / model', 'आइटम ब्रांड / मॉडल')}
          </Text>
          <TextInput
            placeholder={t(
              'e.g. Crompton ceiling fan, 1HP water pump',
              'जैसे: सीलिंग फैन, 1HP पानी पंप'
            )}
            placeholderTextColor={colors.textMuted}
            value={deviceModel}
            onChangeText={setDeviceModel}
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <View style={styles.tagsRow}>
            {QUICK_FAULTS.map((item, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => appendFaultTag(t(item.en, item.hi))}
                activeOpacity={0.78}
                style={[
                  styles.faultChip,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.faultChipText, { color: colors.text }]}>
                  + {t(item.en, item.hi)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            {t('Problem', 'समस्या')}
          </Text>
          <TextInput
            placeholder={t('Describe issue...', 'समस्या लिखें...')}
            placeholderTextColor={colors.textMuted}
            value={issueDesc}
            onChangeText={setIssueDesc}
            multiline
            numberOfLines={3}
            style={[
              styles.inputArea,
              {
                backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            {t('Name', 'नाम')}
          </Text>
          <TextInput
            placeholder={t('Your name', 'आपका नाम')}
            placeholderTextColor={colors.textMuted}
            value={customerName}
            onChangeText={setCustomerName}
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            {t('Phone number', 'मोबाइल नंबर')}
          </Text>
          <TextInput
            placeholder="98XXXXXXXX"
            placeholderTextColor={colors.textMuted}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={10}
            style={[
              styles.input,
              styles.monoInput,
              {
                backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.85}
            style={styles.submitBtn}
          >
            <CheckCircle2 size={18} color="#FFFFFF" />
            <Text style={styles.submitBtnText}>
              {isSubmitting
                ? t('Generating...', 'बन रहा है...')
                : t('Generate token', 'टोकन बनाएं')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 112,
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  block: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  catCard: {
    width: '48.4%',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  photoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  removePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  removePhotoText: {
    color: '#BA1A1A',
    fontSize: 12,
    fontWeight: '600',
  },
  photoButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoActionBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  previewImage: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  monoInput: {
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  faultChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  faultChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  inputArea: {
    minHeight: 72,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    minHeight: 48,
    borderRadius: 12,
    marginTop: 6,
    paddingHorizontal: 16,
    gap: 8,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});