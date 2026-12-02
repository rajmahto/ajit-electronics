export type MoreSubScreen =
  | 'overview'
  | 'customers'
  | 'customer_detail'
  | 'purchases'
  | 'new_purchase'
  | 'suppliers'
  | 'supplier_detail'
  | 'analytics'
  | 'warranty'
  | 'repairs'
  | 'repair_detail'
  | 'new_repair'
  | 'settings';

export interface DerivedCustomer {
  id: string;
  name: string;
  phone: string;
  totalSpentPaise: number;
  billCount: number;
  firstPurchasedAtMs: number;
  lastPurchasedAtMs: number;
  lastDateLabel: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  phone: string;
  businessName: string;
  address: string;
  outstandingPaise: number;
  totalPurchasedPaise: number;
  totalPaidPaise: number;
  notes?: string;
}

export type WarrantyFilterTab = 'all' | 'active' | 'expiring' | 'expired';