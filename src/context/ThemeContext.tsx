import React, { createContext, useContext, useMemo, useState } from 'react';

export type PortalRoute = 'customer' | 'owner_login' | 'owner';
export type CustomerMode = 'repair' | 'store';
export type RepairDockTab = 'home' | 'request' | 'status' | 'info';
export type StoreDockTab = 'home' | 'products' | 'categories' | 'info';
export type OwnerTab = 'requests' | 'repairs' | 'store' | 'finance';
export type AppThemeMode = 'light' | 'dark' | 'black';

export interface ThemeColors {
  background: string;
  card: string;
  glassSurface: string;
  glassBorder: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryTint: string;
  dockBg: string;
}

export interface ThemeContextType {
  theme: AppThemeMode;
  setTheme: (nextTheme: AppThemeMode) => void;
  toggleTheme: () => void;
  accentColor: string;
  setAccentColor: (hex: string) => void;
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
  lockOwnerSession: () => void;
  isShopOpen: boolean;
  setIsShopOpen: (open: boolean) => void;
  toggleShopOpen: () => void;
}

const DEFAULT_ACCENT = '#2563EB';

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) {
    return `rgba(37, 99, 235, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const buildColors = (mode: AppThemeMode, accent: string): ThemeColors => {
  const primary = accent || DEFAULT_ACCENT;

  if (mode === 'black') {
    return {
      background: '#000000',
      card: '#0B0B0F',
      glassSurface: 'rgba(11, 11, 15, 0.90)',
      glassBorder: 'rgba(255, 255, 255, 0.14)',
      text: '#F8FAFC',
      textMuted: '#9CA3AF',
      border: '#262630',
      primary,
      primaryTint: hexToRgba(primary, 0.18),
      dockBg: 'rgba(11, 11, 15, 0.78)',
    };
  }

  if (mode === 'dark') {
    return {
      background: '#090D16',
      card: '#0F172A',
      glassSurface: 'rgba(15, 23, 42, 0.84)',
      glassBorder: 'rgba(255, 255, 255, 0.14)',
      text: '#FFFFFF',
      textMuted: '#94A3B8',
      border: '#1E293B',
      primary,
      primaryTint: hexToRgba(primary, 0.16),
      dockBg: 'rgba(15, 23, 42, 0.62)',
    };
  }

  return {
    background: '#FFFFFF',
    card: '#FFFFFF',
    glassSurface: 'rgba(255, 255, 255, 0.88)',
    glassBorder: 'rgba(9, 13, 22, 0.09)',
    text: '#090D16',
    textMuted: '#475569',
    border: '#E2E8F0',
    primary,
    primaryTint: hexToRgba(primary, 0.10),
    dockBg: 'rgba(255, 255, 255, 0.62)',
  };
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<AppThemeMode>('light');
  const [accentColor, setAccentColor] = useState<string>(DEFAULT_ACCENT);
  const [route, setRoute] = useState<PortalRoute>('customer');
  const [customerMode, setCustomerMode] = useState<CustomerMode>('repair');
  const [repairTab, setRepairTab] = useState<RepairDockTab>('home');
  const [storeTab, setStoreTab] = useState<StoreDockTab>('home');
  const [ownerTab, setOwnerTab] = useState<OwnerTab>('requests');
  const [isOwnerAuthenticated, setIsOwnerAuthenticated] =
    useState<boolean>(false);
  const [isShopOpen, setIsShopOpen] = useState<boolean>(true);

  const toggleTheme = () => {
    setTheme((prev) => {
      if (prev === 'light') return 'dark';
      if (prev === 'dark') return 'black';
      return 'light';
    });
  };

  const lockOwnerSession = () => {
    setIsOwnerAuthenticated(false);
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

  const colors = useMemo(
    () => buildColors(theme, accentColor),
    [theme, accentColor]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        accentColor,
        setAccentColor,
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
        lockOwnerSession,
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