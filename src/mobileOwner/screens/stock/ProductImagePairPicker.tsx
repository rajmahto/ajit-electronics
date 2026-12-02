import React from 'react';
import {
  Alert,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus, Trash2 } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import type { MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  imageUri: string;
  onChangeImage: (uri: string) => void;
}

export const ProductImagePairPicker: React.FC<Props> = ({
  tokens,
  imageUri,
  onChangeImage,
}) => {
  const { t } = useLanguage();

  const openPermissionSettingsAlert = (title: string, msg: string) => {
    Alert.alert(title, msg, [
      { text: t('Cancel', 'रद्द करें'), style: 'cancel' },
      {
        text: t('Open Settings', 'सेटिंग्स खोलें'),
        onPress: () => Linking.openSettings().catch(() => {}),
      },
    ]);
  };

  const pickImage = async (source: 'camera' | 'gallery') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          openPermissionSettingsAlert(
            t('Camera Permission Required', 'कैमरा अनुमति आवश्यक है'),
            t(
              'Please enable Camera permission in device settings to capture product photo.',
              'प्रोडक्ट फोटो खींचने के लिए डिवाइस सेटिंग्स में कैमरा अनुमति चालू करें।'
            )
          );
          return;
        }

        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.72,
          allowsEditing: true,
          aspect: [4, 3],
        });

        if (!res.canceled && res.assets?.[0]?.uri) {
          onChangeImage(res.assets[0].uri);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          openPermissionSettingsAlert(
            t('Gallery Permission Required', 'गैलरी अनुमति आवश्यक है'),
            t(
              'Please allow photo library access in device settings to select product photo.',
              'फोटो चुनने के लिए डिवाइस सेटिंग्स में गैलरी अनुमति दें।'
            )
          );
          return;
        }

        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.72,
          allowsEditing: true,
          aspect: [4, 3],
        });

        if (!res.canceled && res.assets?.[0]?.uri) {
          onChangeImage(res.assets[0].uri);
        }
      }
    } catch {
      Alert.alert(
        t('Image Selection Error', 'फोटो चुनने में त्रुटि'),
        t('Could not open camera or gallery.', 'कैमरा या गैलरी नहीं खुल सकी।')
      );
    }
  };

  return (
    <DashboardCard tokens={tokens} style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
          {t('Product Photo * (Required)', 'प्रोडक्ट फोटो * (अनिवार्य)')}
        </Text>
        {Boolean(imageUri) && (
          <TouchableOpacity
            onPress={() => onChangeImage('')}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Trash2 size={15} color="#DC2626" />
          </TouchableOpacity>
        )}
      </View>

      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.previewImg} resizeMode="cover" />
      ) : (
        <View
          style={[
            styles.placeholderBox,
            {
              backgroundColor: tokens.subtleBg,
              borderColor: '#DC2626',
              borderWidth: 1,
            },
          ]}
        >
          <Text style={[styles.requiredTag, { color: '#DC2626' }]}>
            {t('Photo Compulsory — Tap Camera or Gallery', 'फोटो अनिवार्य है — कैमरा या गैलरी चुनें')}
          </Text>
        </View>
      )}

      <View style={styles.btnRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => pickImage('camera')}
          style={[styles.smallAction, { backgroundColor: tokens.accent }]}
        >
          <Camera size={14} color="#FFFFFF" />
          <Text style={styles.smallActionText}>{t('Take Photo', 'कैमरा')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => pickImage('gallery')}
          style={[
            styles.smallAction,
            {
              backgroundColor: tokens.subtleBg,
              borderColor: tokens.cardBorder,
              borderWidth: tokens.hairlineWidth,
            },
          ]}
        >
          <ImagePlus size={14} color={tokens.textPrimary} />
          <Text style={[styles.smallAltText, { color: tokens.textPrimary }]}>
            {t('Choose Gallery', 'गैलरी')}
          </Text>
        </TouchableOpacity>
      </View>
    </DashboardCard>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  previewImg: {
    width: '100%',
    height: 150,
    borderRadius: 14,
  },
  placeholderBox: {
    width: '100%',
    height: 130,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  requiredTag: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  smallAction: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  smallActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  smallAltText: {
    fontSize: 12,
    fontWeight: '700',
  },
});