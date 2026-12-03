export type CustomerTabKey = 'ad' | 'products' | 'request' | 'status' | 'shop';

export type ProductsDockKey = 'home' | 'categories' | 'enquiry' | 'shop';

export type RepairStatusKey =
  | 'TOKEN_ISSUED'
  | 'NEW_PART_ADDED'
  | 'RATE_NEGOTIATION'
  | 'IN_REPAIR'
  | 'READY_FOR_PICKUP'
  | 'DELIVERED';

export interface RepairTicketItem {
  id: string;
  customerName: string;
  phone: string;
  category: string;
  deviceModel: string;
  issueDesc: string;
  photoUri: string;
  status: RepairStatusKey | string;
  newPartName?: string;
  newPartNotified?: boolean;
  rateAmount?: number;
  negotiatedRate?: number;
  rateNegotiationNote?: string;
  estimateApproved?: boolean;
  createdAt: string;
}