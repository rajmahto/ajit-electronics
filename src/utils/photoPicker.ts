import { Alert, Platform } from 'react-native';

export const pickPhotoFromDesktopFile = (): Promise<string | null> => {
  return new Promise((resolve) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      resolve(null);
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        resolve(typeof reader.result === 'string' ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };

    input.click();
  });
};

export const pickPhotoFromPhoneGallery = async (): Promise<string | null> => {
  try {
    const ImagePicker = await import('expo-image-picker');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Please allow gallery access to select photo.');
      return null;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.75,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return null;
    return res.assets[0].uri;
  } catch {
    Alert.alert('Gallery Unavailable', 'Image picker module is not available here.');
    return null;
  }
};

export const takePhotoWithPhoneCamera = async (): Promise<string | null> => {
  try {
    const ImagePicker = await import('expo-image-picker');
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Please allow camera access to click photo.');
      return null;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.75,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return null;
    return res.assets[0].uri;
  } catch {
    Alert.alert('Camera Unavailable', 'Camera module is not available here.');
    return null;
  }
};