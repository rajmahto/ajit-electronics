import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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

export const MobileOwnerShell: React.FC = () => {
  const { theme, accentColor } = useTheme();
  const [activeTab, setActiveTab] = useState<PrimaryMobileTab>('dashboard');

  const tokens = useMemo(
    () => getMobileThemeTokens(theme, accentColor),
    [theme, accentColor]
  );

  const handleNavigate = (tab: PrimaryMobileTab) => {
    setActiveTab(tab);
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.root, { backgroundColor: tokens.canvasBg }]}
    >
      <View style={styles.body}>
        {activeTab === 'dashboard' && (
          <MobileOwnerDashboard tokens={tokens} onNavigate={handleNavigate} />
        )}

        {activeTab === 'billing' && <MobileBillingModule tokens={tokens} />}

        {activeTab === 'stock' && <MobileStockModule tokens={tokens} />}

        {activeTab === 'more' && <MobileMoreModule tokens={tokens} />}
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
  root: { flex: 1 },
  body: { flex: 1 },
});