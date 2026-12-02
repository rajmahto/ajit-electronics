import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useInventory } from '../../../context/InventoryContext';
import { useRepair } from '../../../context/RepairContext';
import { useLanguage } from '../../../context/LanguageContext';
import { MoreOverviewScreen } from './MoreOverviewScreen';
import { CustomersModuleScreen } from './CustomersModuleScreen';
import { PurchasesModuleScreen } from './PurchasesModuleScreen';
import { SuppliersModuleScreen } from './SuppliersModuleScreen';
import { AnalyticsModuleScreen } from './AnalyticsModuleScreen';
import { WarrantyModuleScreen } from './WarrantyModuleScreen';
import { RepairsModuleScreen } from './RepairsModuleScreen';
import { SettingsModuleScreen } from './SettingsModuleScreen';
import type { MobileThemeTokens } from '../../theme/mobileTheme';
import type { MoreSubScreen } from './types';

interface Props {
  tokens: MobileThemeTokens;
  onLockDesk?: () => void;
}

export const MobileMoreModule: React.FC<Props> = ({ tokens, onLockDesk }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;
  const repairCtx = useRepair() as any;

  const items: any[] = Array.isArray(invCtx?.items) ? invCtx.items : [];
  const bills: any[] = Array.isArray(invCtx?.bills) ? invCtx.bills : [];
  const repairRequests: any[] = Array.isArray(repairCtx?.repairRequests)
    ? repairCtx.repairRequests
    : [];

  const [currentScreen, setCurrentScreen] = useState<MoreSubScreen>('overview');

  const pendingRepairsCount = useMemo(() => {
    return repairRequests.filter((r) => String(r.status || '').toLowerCase() === 'pending').length;
  }, [repairRequests]);

  const activeWarrantiesCount = useMemo(() => {
    const now = Date.now();
    return bills.filter((b) => Number(b.warrantyExpiresAtMs || 0) > now).length;
  }, [bills]);

  const lowStockCount = useMemo(() => {
    return items.filter((it) => {
      const stock = Number(it.currentStock || 0);
      const th = Number(it.lowStockThreshold ?? 5);
      return stock <= th;
    }).length;
  }, [items]);

  const handleLockDeskConfirm = () => {
    Alert.alert(
      t('Lock Owner Desk', 'मालिक डेस्क लॉक करें'),
      t('Are you sure you want to lock the session now?', 'क्या आप सत्र को अभी सुरक्षित रूप से लॉक करना चाहते हैं?'),
      [
        { text: t('Cancel', 'रद्द करें'), style: 'cancel' },
        {
          text: t('Lock Now', 'लॉक करें'),
          style: 'destructive',
          onPress: () => {
            if (typeof onLockDesk === 'function') {
              onLockDesk();
            } else {
              Alert.alert(t('Desk Locked', 'डेस्क लॉक हो गया'), t('Authentication will be required on return.', 'वापस आने पर ऑथेंटिकेशन की आवश्यकता होगी।'));
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {currentScreen === 'overview' && (
        <MoreOverviewScreen
          tokens={tokens}
          pendingRepairsCount={pendingRepairsCount}
          activeWarrantiesCount={activeWarrantiesCount}
          lowStockCount={lowStockCount}
          supplierCount={2}
          onNavigateSub={(s) => setCurrentScreen(s)}
          onLockDesk={handleLockDeskConfirm}
        />
      )}

      {currentScreen === 'customers' && (
        <CustomersModuleScreen
          tokens={tokens}
          bills={bills}
          onBack={() => setCurrentScreen('overview')}
        />
      )}

      {currentScreen === 'purchases' && (
        <PurchasesModuleScreen
          tokens={tokens}
          onBack={() => setCurrentScreen('overview')}
        />
      )}

      {currentScreen === 'suppliers' && (
        <SuppliersModuleScreen
          tokens={tokens}
          onBack={() => setCurrentScreen('overview')}
        />
      )}

      {currentScreen === 'analytics' && (
        <AnalyticsModuleScreen
          tokens={tokens}
          onBack={() => setCurrentScreen('overview')}
        />
      )}

      {currentScreen === 'warranty' && (
        <WarrantyModuleScreen
          tokens={tokens}
          onBack={() => setCurrentScreen('overview')}
        />
      )}

      {currentScreen === 'repairs' && (
        <RepairsModuleScreen
          tokens={tokens}
          onBack={() => setCurrentScreen('overview')}
        />
      )}

      {currentScreen === 'settings' && (
        <SettingsModuleScreen
          tokens={tokens}
          onBack={() => setCurrentScreen('overview')}
          onLockDesk={handleLockDeskConfirm}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});