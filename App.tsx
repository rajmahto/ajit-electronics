import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider } from './src/context/LanguageContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { RepairProvider } from './src/context/RepairContext';
import { ReviewProvider } from './src/context/ReviewContext';
import { InventoryProvider } from './src/context/InventoryContext';

import { CustomerShowcase } from './src/customer/CustomerShowcase';

import { OwnerAuthPage } from './src/owner/OwnerAuthPage';
import { DesktopBillingPage } from './src/owner/DesktopBillingPage';
import { MobileOwnerShell } from './src/mobileOwner/MobileOwnerShell';

const MainApp = () => {
  const themeCtx = useTheme() as any;
  const { theme, colors, route, isShopOpen } = themeCtx;
  const { width } = useWindowDimensions();
  const isDesktopOwner = width >= 900;

  const setAppRoute = (nextRoute: string) => {
    if (typeof themeCtx?.setRoute === 'function') {
      themeCtx.setRoute(nextRoute);
    } else if (typeof themeCtx?.navigate === 'function') {
      themeCtx.navigate(nextRoute);
    } else if (typeof themeCtx?.setActiveRoute === 'function') {
      themeCtx.setActiveRoute(nextRoute);
    }
  };

  const handleOpenOwner = () => {
    setAppRoute('owner_login');
  };

  const handleExitToCustomer = () => {
    setAppRoute('customer');
  };

  const renderOwnerScreen = () => {
    if (isDesktopOwner) {
      return <DesktopBillingPage />;
    }

    return <MobileOwnerShell onExitToCustomer={handleExitToCustomer} />;
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />

      {!isShopOpen && (
        <View style={styles.closedBeacon} pointerEvents="none">
          <View style={styles.beaconDot} />
        </View>
      )}

      {route === 'customer' && (
        <CustomerShowcase onOpenOwner={handleOpenOwner} />
      )}

      {route === 'owner_login' && <OwnerAuthPage />}

      {route === 'owner' && renderOwnerScreen()}
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <RepairProvider>
            <ReviewProvider>
              <InventoryProvider>
                <MainApp />
              </InventoryProvider>
            </ReviewProvider>
          </RepairProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  closedBeacon: {
    position: 'absolute',
    top: 44,
    right: 16,
    zIndex: 90,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(220, 38, 38, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  beaconDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#DC2626',
  },
});