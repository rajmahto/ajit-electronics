import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { glassShadowStyle, type MobileGlassTheme } from '../../theme/glassTheme';

interface GlassCardProps {
  glass: MobileGlassTheme;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  highlighted?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  glass,
  children,
  style,
  highlighted = false,
}) => {
  const webBackdrop: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(16px) saturate(150%)',
          WebkitBackdropFilter: 'blur(16px) saturate(150%)',
        } as ViewStyle)
      : {};

  return (
    <View
      style={[
        styles.card,
        glassShadowStyle,
        webBackdrop,
        {
          backgroundColor: glass.glassBg,
          borderColor: highlighted ? glass.accentBorder : glass.glassBorder,
          borderWidth: glass.hairlineWidth,
        },
        style,
      ]}
    >
      {Platform.OS === 'ios' && (
        <BlurView
          intensity={glass.blurIntensity}
          tint={glass.blurTint}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    overflow: 'hidden',
  },
  content: {
    padding: 16,
  },
});