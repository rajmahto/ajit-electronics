import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { DesktopTopNav } from './components/DesktopTopNav';
import { DesktopHomePage } from './DesktopHomePage';
import { DesktopProductsPage } from './DesktopProductsPage';
import { DesktopRequestPage } from './DesktopRequestPage';
import { DesktopShopPage } from './DesktopShopPage';
import { DesktopStatusPage } from './DesktopStatusPage';
import type { DesktopRepairTicket, DesktopTabKey } from './types/desktop.types';

interface Props {
  onOpenOwner?: () => void;
}

export const CustomerDesktopShell: React.FC<Props> = ({ onOpenOwner }) => {
  const { colors } = useTheme();

  const [activeTab, setActiveTab] = useState<DesktopTabKey>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [trackQuery, setTrackQuery] = useState<string>('');
  const [sessionTickets, setSessionTickets] = useState<DesktopRepairTicket[]>(
    []
  );

  const handleNavigate = (
    tab: DesktopTabKey,
    params?: { category?: string }
  ) => {
    if (params?.category) {
      setSelectedCategory(params.category);
    }
    setActiveTab(tab);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <DesktopTopNav
        activeTab={activeTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        onOpenOwner={onOpenOwner}
      />

      {activeTab === 'home' && <DesktopHomePage onNavigateTab={handleNavigate} />}

      {activeTab === 'products' && (
        <DesktopProductsPage initialCategory={selectedCategory} />
      )}

      {activeTab === 'repair' && (
        <DesktopRequestPage
          initialCategory={selectedCategory}
          onTokenCreated={(ticket) => {
            setSessionTickets((prev) => [
              ticket,
              ...prev.filter((item) => item.id !== ticket.id),
            ]);
          }}
          onTrackToken={(tokenId) => {
            setTrackQuery(tokenId);
            setActiveTab('track');
          }}
        />
      )}

      {activeTab === 'track' && (
        <DesktopStatusPage
          initialQuery={trackQuery}
          sessionTickets={sessionTickets}
        />
      )}

      {activeTab === 'shop' && <DesktopShopPage onOpenOwner={onOpenOwner} />}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});