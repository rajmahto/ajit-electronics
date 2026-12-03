import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { AdPage } from './AdPage';
import { CustomerMobileDock } from './components/CustomerMobileDock';
import { ProductsPage } from './ProductsPage';
import { RequestPage } from './RequestPage';
import { ShopPage } from './ShopPage';
import { StatusPage } from './StatusPage';
import type { CustomerTabKey, RepairTicketItem } from './types/customer.types';

interface Props {
  onOpenOwner?: () => void;
}

export const CustomerMobileShell: React.FC<Props> = ({ onOpenOwner }) => {
  const { colors } = useTheme();

  const [activeTab, setActiveTab] = useState<CustomerTabKey>('ad');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [requestCategory, setRequestCategory] = useState('fan');
  const [statusQuery, setStatusQuery] = useState('');
  const [sessionTickets, setSessionTickets] = useState<RepairTicketItem[]>([]);

  const handleOpenProducts = (cat?: string) => {
    if (cat) setSelectedCategory(cat);
    setActiveTab('products');
  };

  const handleSelectTab = (
    tab: CustomerTabKey,
    params?: { category?: string }
  ) => {
    if (params?.category) {
      if (tab === 'request') {
        setRequestCategory(params.category);
      } else if (tab === 'products') {
        setSelectedCategory(params.category);
      }
    }
    setActiveTab(tab);
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      {activeTab === 'ad' && (
        <AdPage
          onNavigateTab={handleSelectTab}
          onOpenProductsMode={handleOpenProducts}
        />
      )}

      {activeTab === 'products' && (
        <ProductsPage
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          initialCategory={selectedCategory}
        />
      )}

      {activeTab === 'request' && (
        <RequestPage
          initialCategory={requestCategory}
          onBack={() => setActiveTab('ad')}
          onTokenGenerated={(createdTicket) => {
            setSessionTickets((prev) => [
              createdTicket,
              ...prev.filter((item) => item.id !== createdTicket.id),
            ]);
          }}
          onSubmittedToStatus={(token, nextPage) => {
            setStatusQuery(token);
            setActiveTab(nextPage || 'status');
          }}
        />
      )}

      {activeTab === 'status' && (
        <StatusPage
          initialQuery={statusQuery}
          sessionTickets={sessionTickets}
        />
      )}

      {activeTab === 'shop' && (
        <ShopPage
          onNavigateTab={handleSelectTab}
          onOpenOwner={onOpenOwner}
        />
      )}

      <CustomerMobileDock
        activeTab={activeTab}
        onSelectTab={(tab) => handleSelectTab(tab)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});