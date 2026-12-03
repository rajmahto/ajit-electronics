import React from 'react';
import { useWindowDimensions } from 'react-native';
import { CustomerDesktopShell } from './desktop/CustomerDesktopShell';
import { CustomerMobileShell } from './mobile/CustomerMobileShell';

interface Props {
  onOpenOwner?: () => void;
}

export const CustomerShowcase: React.FC<Props> = ({ onOpenOwner }) => {
  const { width } = useWindowDimensions();

  if (width >= 900) {
    return <CustomerDesktopShell onOpenOwner={onOpenOwner} />;
  }

  return <CustomerMobileShell onOpenOwner={onOpenOwner} />;
};

export default CustomerShowcase;