import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Fan,
  Image as ImageIcon,
  Phone,
  PlugZap,
  Ticket,
  Trash2,
  Wrench,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useRepair } from '../../context/RepairContext';
import { useTheme } from '../../context/ThemeContext';
import type {
  DesktopRepairTicket,
  RepairCategoryKey,
} from './types/desktop.types';

interface Props {
  initialCategory?: string;
  onTokenCreated?: (ticket: DesktopRepairTicket) => void;
  onTrackToken?: (tokenId: string) => void;
}

const CATEGORIES: {
  id: RepairCategoryKey;
  en: string;
  hi: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}[] = [
  { id: 'fan', en: 'Fan', hi: 'पंखा', Icon: Fan },
  { id: 'pump', en: 'Pump', hi: 'पंप', Icon: Droplets },
  { id: 'appliances', en: 'Appliances', hi: 'उपकरण', Icon: PlugZap },
  { id: 'others', en: 'Others', hi: 'अन्य', Icon: Wrench },
];

const FAULT_TAGS = [
  'Slow Speed / Capacitor',
  'Motor Humming / Jammed',
  'Coil Burnt / Rewinding',
  'Bearing Noise',
  'Water Leak / Seal',
];

export const DesktopRequestPage: React.FC<Props> = ({
  initialCategory = 'fan',
  onTokenCreated,
  onTrackToken,
}) => {
  const { t } = useLanguage();
  const { colors, theme } = useTheme();
  const repairCtx = useRepair() as any;
  const isDark = theme === 'dark';

  const [category, setCategory] = useState<string>(initialCategory || 'fan');
  const [deviceModel, setDeviceModel] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([
    'Slow Speed / Capacitor',
  ]);
  const [issueDesc, setIssueDesc] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [generatedToken, setGeneratedToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const pickPhoto = async (source: 'camera' | 'gallery') => {
    try {
      if (source === 'camera') {
        if (Platform.OS !== 'web') {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            Alert.alert(
              t('Camera permission needed', 'कैमरा अनुमति आवश्यक है')
            );
            return;
          }
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.75,
        });
        if (!res.canceled && res.assets?.[0]?.uri) {
          setPhotoUri(res.assets[0].uri);
          setPhotoName(res.assets[0].fileName || 'repair_item_photo.jpg');
        }
        return;
      }

      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            t('Gallery permission needed', 'गैलरी अनुमति आवश्यक है')
          );
          return;
        }
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.75,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setPhotoUri(res.assets[0].uri);
        setPhotoName(res.assets[0].fileName || 'gallery_item_photo.jpg');
      }
    } catch {
      Alert.alert(t('Photo picker error', 'फोटो चुनने में समस्या आई'));
    }
  };

  const handleSubmit = async () => {
    const cleanPhone = phone.replace(/\D/g, '');
    if (!deviceModel.trim()) {
      Alert.alert(t('Brand & Model required', 'ब्रांड और मॉडल दर्ज करें'));
      return;
    }
    if (!customerName.trim()) {
      Alert.alert(t('Name required', 'अपना नाम दर्ज करें'));
      return;
    }
    if (cleanPhone.length < 10) {
      Alert.alert(
        t(
          'Valid 10-digit mobile number required',
          'सही 10 अंकों का मोबाइल नंबर दर्ज करें'
        )
      );
      return;
    }
    if (!photoUri.trim()) {
      Alert.alert(
        t('Photo is mandatory', 'रिपेयर टोकन के लिए फोटो अनिवार्य है'),
        t(
          'Please capture or attach a photo of the fan, pump, or appliance.',
          'कृपया पंखे, पंप या उपकरण की फोटो अटैच करें।'
        )
      );
      return;
    }

    setSubmitting(true);
    const tokenId = `AE-${Math.floor(4100 + Math.random() * 899)}`;
    const notesCombined = [
      selectedTags.length > 0 ? `Tags: ${selectedTags.join(', ')}` : '',
      issueDesc.trim(),
    ]
      .filter(Boolean)
      .join(' | ');

    const ticket: DesktopRepairTicket = {
      id: tokenId,
      customerName: customerName.trim(),
      phone: cleanPhone.slice(0, 10),
      category,
      deviceModel: deviceModel.trim(),
      faultTags: selectedTags,
      issueDesc: notesCombined || t('Walk-in repair request', 'रिपेयर अनुरोध'),
      photoUri,
      photoName: photoName || 'item_photo.jpg',
      status: 'TOKEN_ISSUED',
      estimateAmount: 350,
      createdAt: new Date().toISOString(),
    };

    try {
      if (typeof repairCtx?.addTicket === 'function') {
        await repairCtx.addTicket(ticket);
      } else if (typeof repairCtx?.createTicket === 'function') {
        await repairCtx.createTicket(ticket);
      }
    } catch {
      // Fallback UI update still preserves generated token
    }

    setGeneratedToken(tokenId);
    setSubmitting(false);
    if (onTokenCreated) {
      onTokenCreated(ticket);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.maxContainer}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('Generate Repair Token', 'रिपेयर टोकन बनाएं')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {t(
              'Pre-register your fan, pump, or appliance with a mandatory photo — no customer login required.',
              'फोटो के साथ पंखा, पंप या उपकरण का टोकन बनाएं — बिना लॉगिन के।'
            )}
          </Text>
        </View>

        <View style={styles.columnsRow}>
          {/* Left Form Column */}
          <View
            style={[
              styles.formCard,
              {
                backgroundColor: isDark ? colors.card : '#FFFFFF',
                borderColor: colors.border,
              },
            ]}
          >
            {/* Category Selector */}
            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('Item Category', 'सामान की कैटेगरी')}
              </Text>
              <View style={styles.catGrid}>
                {CATEGORIES.map((item) => {
                  const IconComp = item.Icon;
                  const active = category.toLowerCase() === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => setCategory(item.id)}
                      activeOpacity={0.82}
                      style={[
                        styles.catBtn,
                        {
                          backgroundColor: active
                            ? '#2563EB'
                            : isDark
                            ? '#1E293B'
                            : '#F1F5F9',
                          borderColor: active ? '#2563EB' : colors.border,
                        },
                      ]}
                    >
                      <IconComp
                        size={16}
                        color={active ? '#FFFFFF' : '#2563EB'}
                      />
                      <Text
                        style={[
                          styles.catBtnText,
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

            {/* Brand & Model */}
            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('Brand & Model', 'ब्रांड और मॉडल')}
              </Text>
              <TextInput
                value={deviceModel}
                onChangeText={setDeviceModel}
                placeholder={t(
                  'e.g., Crompton 1200mm Ceiling Fan or Kirloskar 0.5HP Pump',
                  'जैसे: Crompton सीलिंग फैन या Kirloskar पंप'
                )}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            {/* Quick Fault Tags */}
            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('Quick Fault Tags', 'सामान्य समस्या टैग')}
              </Text>
              <View style={styles.tagsWrap}>
                {FAULT_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <TouchableOpacity
                      key={tag}
                      onPress={() => toggleTag(tag)}
                      activeOpacity={0.8}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: active
                            ? isDark
                              ? '#1E3A8A'
                              : '#E0E7FF'
                            : isDark
                            ? '#1E293B'
                            : '#F1F5F9',
                          borderColor: active ? '#2563EB' : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tagText,
                          {
                            color: active
                              ? isDark
                                ? '#DBEAFE'
                                : '#1E3A8A'
                              : colors.textMuted,
                          },
                        ]}
                      >
                        {tag}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Problem Notes */}
            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('Problem Notes', 'समस्या का विवरण')}
              </Text>
              <TextInput
                value={issueDesc}
                onChangeText={setIssueDesc}
                multiline
                numberOfLines={3}
                placeholder={t(
                  'Describe the issue (e.g., slow speed, motor humming, leakage)',
                  'समस्या लिखें (जैसे: धीमी स्पीड, मोटर में आवाज)'
                )}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            {/* Name & Phone */}
            <View style={styles.twoCol}>
              <View style={[styles.fieldBlock, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.text }]}>
                  {t('Your Name', 'आपका नाम')}
                </Text>
                <TextInput
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder={t('Enter full name', 'पूरा नाम लिखें')}
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              <View style={[styles.fieldBlock, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.text }]}>
                  {t('10-Digit Mobile Number', '10 अंकों का मोबाइल नंबर')}
                </Text>
                <View
                  style={[
                    styles.phoneWrap,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Phone size={15} color={colors.textMuted} />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholder="9876543210"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.phoneInput, { color: colors.text }]}
                  />
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
              style={styles.submitBtn}
            >
              <Ticket size={16} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>
                {submitting
                  ? t('Generating...', 'टोकन बन रहा है...')
                  : t('Generate Repair Token', 'रिपेयर टोकन बनाएं')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Right Column: Mandatory Photo + Token Card */}
          <View style={styles.rightColumn}>
            <View
              style={[
                styles.sideCard,
                {
                  backgroundColor: isDark ? colors.card : '#FFFFFF',
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.sideHeader}>
                <Text style={[styles.sideTitle, { color: colors.text }]}>
                  {t('Item Photo', 'सामान की फोटो')}
                </Text>
                <View style={styles.reqBadge}>
                  <Text style={styles.reqText}>
                    {t('Mandatory', 'अनिवार्य')}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.uploadBox,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.twoCol}>
                  <TouchableOpacity
                    onPress={() => pickPhoto('camera')}
                    activeOpacity={0.8}
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Camera size={15} color="#2563EB" />
                    <Text style={[styles.pickerText, { color: colors.text }]}>
                      {t('Camera', 'कैमरा')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => pickPhoto('gallery')}
                    activeOpacity={0.8}
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <ImageIcon size={15} color="#2563EB" />
                    <Text style={[styles.pickerText, { color: colors.text }]}>
                      {t('Gallery', 'गैलरी')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {photoUri ? (
                  <View
                    style={[
                      styles.previewBox,
                      {
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: photoUri }}
                      style={styles.previewImg}
                      resizeMode="cover"
                    />
                    <View style={styles.previewMeta}>
                      <View style={{ flex: 1 }}>
                        <Text
                          numberOfLines={1}
                          style={[styles.fileName, { color: colors.text }]}
                        >
                          {photoName || 'item_photo.jpg'}
                        </Text>
                        <Text style={styles.attachedOk}>
                          {t('Photo attached', 'फोटो जुड़ गई')}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => {
                          setPhotoUri('');
                          setPhotoName('');
                        }}
                      >
                        <Trash2 size={16} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <Text
                    style={[styles.uploadHint, { color: colors.textMuted }]}
                  >
                    {t(
                      'Attach a clear photo of the item before generating the token.',
                      'टोकन बनाने से पहले सामान की फोटो लगाना जरूरी है।'
                    )}
                  </Text>
                )}
              </View>
            </View>

            {/* Generated Token Card */}
            {Boolean(generatedToken) && (
              <View
                style={[
                  styles.sideCard,
                  {
                    backgroundColor: isDark ? colors.card : '#FFFFFF',
                    borderColor: '#2563EB',
                  },
                ]}
              >
                <View style={styles.sideHeader}>
                  <View style={styles.tokenReadyPill}>
                    <CheckCircle2 size={15} color="#166534" />
                    <Text style={styles.tokenReadyText}>
                      {t('Token Generated', 'टोकन तैयार है')}
                    </Text>
                  </View>
                  <Text style={styles.tokenCode}>{generatedToken}</Text>
                </View>

                <Text style={[styles.tokenNote, { color: colors.textMuted }]}>
                  {t(
                    `Token ${generatedToken} is ready. You can view new part updates and negotiate rates in Track.`,
                    `टोकन ${generatedToken} बन गया है। नए पार्ट और रेट नेगोशिएशन के लिए Track पर जाएं।`
                  )}
                </Text>

                <TouchableOpacity
                  onPress={() => onTrackToken && onTrackToken(generatedToken)}
                  activeOpacity={0.82}
                  style={[
                    styles.trackCtaBtn,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ClipboardCheck size={15} color="#2563EB" />
                  <Text style={[styles.trackCtaText, { color: colors.text }]}>
                    {t(`Track ${generatedToken}`, `${generatedToken} ट्रैक करें`)}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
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
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 28,
    flexWrap: 'wrap',
  },
  formCard: {
    flex: 1.4,
    minWidth: 380,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    gap: 20,
  },
  rightColumn: {
    flex: 1,
    minWidth: 300,
    gap: 20,
  },
  sideCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 16,
  },
  fieldBlock: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  catGrid: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  catBtn: {
    flex: 1,
    minWidth: 110,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  catBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
  },
  phoneWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
  },
  phoneInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    minHeight: 46,
    borderRadius: 999,
    paddingHorizontal: 20,
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  sideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sideTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  reqBadge: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  reqText: {
    color: '#1E3A8A',
    fontSize: 11,
    fontWeight: '600',
  },
  uploadBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  pickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: 999,
    borderWidth: 1,
  },
  pickerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  previewBox: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  previewImg: {
    width: '100%',
    height: 170,
  },
  previewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    gap: 8,
  },
  fileName: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  attachedOk: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  uploadHint: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  tokenReadyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tokenReadyText: {
    color: '#166534',
    fontSize: 12,
    fontWeight: '600',
  },
  tokenCode: {
    backgroundColor: '#E0E7FF',
    color: '#1E3A8A',
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tokenNote: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  trackCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 42,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  trackCtaText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});