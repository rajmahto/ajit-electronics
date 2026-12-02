import React, { useMemo } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useInventory } from '../../../context/InventoryContext';
import { useRepair } from '../../../context/RepairContext';
import { type MobileThemeTokens } from '../../theme/mobileTheme';
import type { PrimaryMobileTab } from '../../components/common/FloatingGlassDock';

import { DashboardHeader } from './DashboardHeader';
import { RevenueSummaryCard } from './RevenueSummaryCard';
import { KpiGridSection } from './KpiGridSection';
import { SalesChartCard } from './SalesChartCard';
import { QuickActionsSection } from './QuickActionsSection';
import { StockAlertsSection } from './StockAlertsSection';
import { RecentBillsSection } from './RecentBillsSection';
import { RepairSummarySection } from './RepairSummarySection';

interface Props {
  tokens: MobileThemeTokens;
  onNavigate: (tab: PrimaryMobileTab, subModule?: string) => void;
}

export const MobileOwnerDashboard: React.FC<Props> = ({ tokens, onNavigate }) => {
  const invCtx = useInventory() as any;
  const repairCtx = useRepair() as any;

  const items: any[] = Array.isArray(invCtx?.items) ? invCtx.items : [];
  const bills: any[] = Array.isArray(invCtx?.bills) ? invCtx.bills : [];
  const pendingRequests: any[] = Array.isArray(repairCtx?.pendingRequests) ? repairCtx.pendingRequests : [];
  const acceptedRequests: any[] = Array.isArray(repairCtx?.acceptedRequests) ? repairCtx.acceptedRequests : [];

  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterdayKey = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const revenueMetrics = useMemo(() => {
    let todaySalesPaise = 0;
    let todayBillsCount = 0;
    let cashSalesPaise = 0;
    let upiSalesPaise = 0;
    let ydaySalesPaise = 0;

    let totalRevenuePaise = 0;
    let grossProfitPaise = 0;
    let itemsSold = 0;

    for (const b of bills) {
      const bDate = new Date(b.purchasedAtMs || b.createdAt || Date.now()).toISOString().slice(0, 10);
      const amt = Number(b.totalPaise || 0);
      const profit = Number(b.profitLossPaise || 0);
      const qty = Number(b.qty || 1);

      totalRevenuePaise += amt;
      grossProfitPaise += profit;
      itemsSold += qty;

      if (bDate === todayKey) {
        todaySalesPaise += amt;
        todayBillsCount += 1;
        if (String(b.paymentMode || '').toUpperCase() === 'CASH') {
          cashSalesPaise += amt;
        } else {
          upiSalesPaise += amt;
        }
      } else if (bDate === yesterdayKey) {
        ydaySalesPaise += amt;
      }
    }

    let salesGrowthPercent: number | null = null;
    if (ydaySalesPaise > 0) {
      salesGrowthPercent = Math.round(((todaySalesPaise - ydaySalesPaise) / ydaySalesPaise) * 100);
    }

    return {
      todaySalesPaise,
      todayBillsCount,
      cashSalesPaise,
      upiSalesPaise,
      salesGrowthPercent,
      totalRevenuePaise,
      grossProfitPaise,
      totalBills: bills.length,
      itemsSold,
    };
  }, [bills, todayKey, yesterdayKey]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header */}
      <DashboardHeader tokens={tokens} onOpenSettings={() => onNavigate('more', 'settings')} />

      {/* 2. Today's Revenue Card */}
      <RevenueSummaryCard
        tokens={tokens}
        todaySalesPaise={revenueMetrics.todaySalesPaise}
        todayBillsCount={revenueMetrics.todayBillsCount}
        cashSalesPaise={revenueMetrics.cashSalesPaise}
        upiSalesPaise={revenueMetrics.upiSalesPaise}
        salesGrowthPercent={revenueMetrics.salesGrowthPercent}
      />

      {/* 3. 2x2 KPI Grid */}
      <KpiGridSection
        tokens={tokens}
        totalRevenuePaise={revenueMetrics.totalRevenuePaise}
        grossProfitPaise={revenueMetrics.grossProfitPaise}
        totalBills={revenueMetrics.totalBills}
        itemsSold={revenueMetrics.itemsSold}
      />

      {/* 4. Sales Trends Chart */}
      <SalesChartCard tokens={tokens} bills={bills} />

      {/* 5. Quick Actions */}
      <QuickActionsSection tokens={tokens} onNavigate={onNavigate} />

      {/* 6. Stock Alerts */}
      <StockAlertsSection
        tokens={tokens}
        items={items}
        onViewAll={() => onNavigate('stock')}
      />

      {/* 7. Recent Bills */}
      <RecentBillsSection
        tokens={tokens}
        bills={bills}
        onViewAll={() => onNavigate('billing')}
      />

      {/* 8. Repair Summary */}
      <RepairSummarySection
        tokens={tokens}
        pendingCount={pendingRequests.length}
        acceptedCount={acceptedRequests.length}
        onViewAll={() => onNavigate('more', 'repairs')}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 110, // Generous padding to prevent overlap with floating dock
    gap: 16,
  },
});