export type Language = 'en' | 'hi';
export type Theme = 'light' | 'dark';

export type DeviceCategory = 'mobile' | 'laptop' | 'tv' | 'sound' | 'electronics' | 'other';

export type RepairStatus =
  | 'received'
  | 'diagnosing'
  | 'waiting_for_parts'
  | 'repairing'
  | 'ready_for_pickup'
  | 'delivered'
  | 'cancelled';

export interface RepairRequest {
  id: string;
  repairCode: string;
  customerName: string;
  customerPhone: string;
  deviceCategory: DeviceCategory;
  brand: string;
  model: string;
  problemDescription: string;
  status: RepairStatus;
  createdAt: string;
}