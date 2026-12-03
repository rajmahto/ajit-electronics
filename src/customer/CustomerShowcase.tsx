import React from 'react';
import { CustomerMobileShell } from './mobile/CustomerMobileShell';

interface Props {
  onOpenOwner?: () => void;
}

export const CustomerShowcase: React.FC<Props> = ({ onOpenOwner }) => {
  return <CustomerMobileShell onOpenOwner={onOpenOwner} />;
};

export default CustomerShowcase;