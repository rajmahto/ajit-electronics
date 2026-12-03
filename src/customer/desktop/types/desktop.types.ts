export type DesktopTabKey = 'home' | 'products' | 'repair' | 'track' | 'shop';

export type RepairCategoryKey = 'fan' | 'pump' | 'appliances' | 'others';

export interface DesktopRepairTicket {
  id: string;
  customerName: string;
  phone: string;
  category: RepairCategoryKey | string;
  deviceModel: string;
  faultTags: string[];
  issueDesc: string;
  photoUri: string;
  photoName?: string;
  status: string;
  newPartName?: string;
  newPartNote?: string;
  estimateAmount: number;
  proposedRate?: number;
  negotiationMessage?: string;
  rateConfirmed?: boolean;
  createdAt: string;
}