import type { PaymentMode } from '../../../context/InventoryContext';

export type BillingStep = 'catalog' | 'cart' | 'success';

export interface MobileCartItem {
  productId: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  costPricePaise: number;
  sellPricePaise: number;
  availableStock: number;
  qty: number;
  warrantyMonths: number;
  isQuickItem?: boolean;
  quality?: string;
}

export interface GeneratedInvoiceLineItem {
  name: string;
  brand: string;
  qty: number;
  sellPricePaise: number;
  totalPaise: number;
}

export interface GeneratedInvoiceSummary {
  billNo: string;
  items: GeneratedInvoiceLineItem[];
  subtotalPaise: number;
  gstPaise: number;
  grandTotalPaise: number;
  paidPaise?: number;
  duePaise?: number;
  customerName: string;
  customerPhone: string;
  paymentMode: PaymentMode;
  dateLabel: string;
  warrantyMonths: number;
}