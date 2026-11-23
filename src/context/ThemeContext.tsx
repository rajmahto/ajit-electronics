import React, { createContext, useContext, useState } from 'react';
import { Theme } from '../types';

export type PortalRoute = 'customer' | 'owner_login' | 'owner';
export type CustomerMode = 'repair' | 'store';
export type RepairDockTab = 'home' | 'request' | 'status' | 'info';
export type StoreDockTab = 'home' | 'products' | 'categories' | 'info';
export type OwnerTab = 'requests' | 'repairs' | 'store' | 'finance';

export interface ThemeColors {
  background: string;
  card: string;
  glassSurface: string;
  glassBorder: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  dockBg: string;
}

export interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  colors: ThemeColors;
  route: PortalRoute;
  setRoute: (route: PortalRoute) => void;
  customerMode: CustomerMode;
  setCustomerMode: (mode: CustomerMode) => void;
  repairTab: RepairDockTab;
  setRepairTab: (tab: RepairDockTab) => void;
  storeTab: StoreDockTab;
  setStoreTab: (tab: StoreDockTab) => void;
  ownerTab: OwnerTab;
  setOwnerTab: (tab: OwnerTab) => void;
  isOwnerAuthenticated: boolean;
  setIsOwnerAuthenticated: (auth: boolean) => void;
  isShopOpen: boolean;
  setIsShopOpen: (open: boolean) => void;
  toggleShopOpen: () => void;
}

const lightColors: ThemeColors = {
  background: '#FFFFFF',
  card: '#FFFFFF',
  glassSurface: 'rgba(255, 255, 255, 0.88)',
  glassBorder: 'rgba(9, 13, 22, 0.09)',
  text: '#090D16',
  textMuted: '#475569',
  border: '#E2E8F0',
  primary: '#2563EB',
  dockBg: 'rgba(255, 255, 255, 0.62)',
};

const darkColors: ThemeColors = {
  background: '#090D16',
  card: '#0F172A',
  glassSurface: 'rgba(15, 23, 42, 0.84)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  text: '#FFFFFF',
  textMuted: '#94A3B8',
  border: '#1E293B',
  primary: '#2563EB',
  dockBg: 'rgba(15, 23, 42, 0.62)',
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>('light');
  const [route, setRoute] = useState<PortalRoute>('customer');
  const [customerMode, setCustomerMode] = useState<CustomerMode>('repair');
  const [repairTab, setRepairTab] = useState<RepairDockTab>('home');
  const [storeTab, setStoreTab] = useState<StoreDockTab>('home');
  const [ownerTab, setOwnerTab] = useState<OwnerTab>('requests');
  const [isOwnerAuthenticated, setIsOwnerAuthenticated] = useState<boolean>(false);
  const [isShopOpen, setIsShopOpen] = useState<boolean>(true);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const toggleShopOpen = () => {
    setIsShopOpen((prev) => !prev);
  };

  const handleSetCustomerMode = (nextMode: CustomerMode) => {
    setCustomerMode(nextMode);
    if (nextMode === 'repair') {
      setRepairTab('home');
    } else {
      setStoreTab('home');
    }
  };

  const colors = theme === 'light' ? lightColors : darkColors;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        colors,
        route,
        setRoute,
        customerMode,
        setCustomerMode: handleSetCustomerMode,
        repairTab,
        setRepairTab,
        storeTab,
        setStoreTab,
        ownerTab,
        setOwnerTab,
        isOwnerAuthenticated,
        setIsOwnerAuthenticated,
        isShopOpen,
        setIsShopOpen,
        toggleShopOpen,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
};