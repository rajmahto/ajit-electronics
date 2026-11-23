import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider } from './src/context/LanguageContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { RepairProvider } from './src/context/RepairContext';
import { ReviewProvider } from './src/context/ReviewContext';
import { InventoryProvider } from './src/context/InventoryContext';

import { HomePage } from './src/customer/HomePage';
import { RequestPage } from './src/customer/RequestPage';
import { StatusPage } from './src/customer/StatusPage';
import { ProductsPage } from './src/customer/ProductsPage';
import { CategoriesPage } from './src/customer/CategoriesPage';
import { InfoPage } from './src/customer/InfoPage';
import { CustomerDock } from './src/components/CustomerDock';

import { OwnerAuthPage } from './src/owner/OwnerAuthPage';
import { RequestsPage } from './src/owner/RequestsPage';
import { StoreManagePage } from './src/owner/StoreManagePage';
import { FinancePage } from './src/owner/FinancePage';
import { DesktopBillingPage } from './src/owner/DesktopBillingPage';
import { OwnerDock } from './src/components/OwnerDock';

const MainApp = () => {
  const {
    theme,
    colors,
    route,
    customerMode,
    repairTab,
    storeTab,
    ownerTab,
    isShopOpen,
  } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktopOwner = width >= 900;

  const renderCustomerScreen = () => {
    if (customerMode === 'repair') {
      switch (repairTab) {
        case 'home':
          return <HomePage />;
        case 'request':
          return <RequestPage />;
        case 'status':
          return <StatusPage />;
        case 'info':
          return <InfoPage />;
        default:
          return <HomePage />;
      }
    }

    switch (storeTab) {
      case 'home':
        return <HomePage />;
      case 'products':
        return <ProductsPage />;
      case 'categories':
        return <CategoriesPage />;
      case 'info':
        return <InfoPage />;
      default:
        return <HomePage />;
    }
  };

  const renderOwnerScreen = () => {
    if (isDesktopOwner) {
      return <DesktopBillingPage />;
    }

    switch (ownerTab) {
      case 'requests':
        return <StoreManagePage />;
      case 'repairs':
        return <RequestsPage />;
      case 'store':
        return <StoreManagePage />;
      case 'finance':
        return <FinancePage />;
      default:
        return <StoreManagePage />;
    }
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
        <>
          {renderCustomerScreen()}
          <CustomerDock />
        </>
      )}

      {route === 'owner_login' && <OwnerAuthPage />}

      {route === 'owner' && (
        <>
          {renderOwnerScreen()}
          {!isDesktopOwner && <OwnerDock />}
        </>
      )}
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