import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { softShadowPreset, type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  highlighted?: boolean;
}

export const DashboardCard: React.FC<Props> = ({
  tokens,
  children,
  style,
  highlighted = false,
}) => {
  return (
    <View
      style={[
        styles.card,
        softShadowPreset,
        {
          backgroundColor: tokens.cardBg,
          borderColor: highlighted ? tokens.accentBorder : tokens.cardBorder,
          borderWidth: tokens.hairlineWidth,
          borderRadius: tokens.radiusCard,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
  },
});