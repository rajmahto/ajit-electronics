import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { getMobileThemeTokens } from './theme/mobileTheme';
import {
  FloatingGlassDock,
  type PrimaryMobileTab,
} from './components/common/FloatingGlassDock';
import { MobileOwnerDashboard } from './screens/dashboard/MobileOwnerDashboard';
import { MobileBillingModule } from './screens/billing/MobileBillingModule';
import { MobileStockModule } from './screens/stock/MobileStockModule';
import { MobileMoreModule } from './screens/more/MobileMoreModule';

interface Props {
  onExitToCustomer?: () => void;
  onLockDesk?: () => void;
}

export const MobileOwnerShell: React.FC<Props> = ({
  onExitToCustomer,
  onLockDesk,
}) => {
  const { theme, accentColor } = useTheme();
  const [activeTab, setActiveTab] = useState<PrimaryMobileTab>('dashboard');

  const tokens = useMemo(
    () => getMobileThemeTokens(theme, accentColor),
    [theme, accentColor]
  );

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = tokens.canvasBg;
      document.documentElement.style.height = '100dvh';
      document.documentElement.style.overflow = 'hidden';
      document.body.style.backgroundColor = tokens.canvasBg;
      document.body.style.height = '100dvh';
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';
      document.body.style.margin = '0';
      return () => {
        document.documentElement.style.height = '';
        document.documentElement.style.overflow = '';
        document.body.style.height = '';
        document.body.style.overflow = '';
        document.body.style.overscrollBehavior = '';
      };
    }
  }, [tokens.canvasBg]);

  const handleNavigate = (tab: PrimaryMobileTab) => {
    setActiveTab(tab);
  };

  const handleDeskLockAndReturn = () => {
    setActiveTab('dashboard');
    if (typeof onLockDesk === 'function') {
      onLockDesk();
    }
    if (typeof onExitToCustomer === 'function') {
      onExitToCustomer();
    }
  };

  const webShellStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          height: '100dvh',
          overscrollBehavior: 'none',
        } as ViewStyle)
      : {};

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.root,
        webShellStyle,
        { backgroundColor: tokens.canvasBg },
      ]}
    >
      <View style={[styles.body, { backgroundColor: tokens.canvasBg }]}>
        {activeTab === 'dashboard' && (
          <MobileOwnerDashboard tokens={tokens} onNavigate={handleNavigate} />
        )}

        {activeTab === 'billing' && <MobileBillingModule tokens={tokens} />}

        {activeTab === 'stock' && <MobileStockModule tokens={tokens} />}

        {activeTab === 'more' && (
          <MobileMoreModule
            tokens={tokens}
            onLockDesk={handleDeskLockAndReturn}
          />
        )}
      </View>

      <FloatingGlassDock
        activeTab={activeTab}
        onSelectTab={handleNavigate}
        tokens={tokens}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  body: {
    flex: 1,
    overflow: 'hidden',
  },
});