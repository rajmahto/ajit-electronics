import type { PaymentMode } from '../../../context/InventoryContext';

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
}

export interface GeneratedInvoiceSummary {
  billNo: string;
  items: {
    name: string;
    brand: string;
    qty: number;
    sellPricePaise: number;
    totalPaise: number;
  }[];
  subtotalPaise: number;
  gstPaise: number;
  grandTotalPaise: number;
  customerName: string;
  customerPhone: string;
  paymentMode: PaymentMode;
  dateLabel: string;
  warrantyMonths: number;
}

export type BillingStep = 'catalog' | 'cart' | 'success';