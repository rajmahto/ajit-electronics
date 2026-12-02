export type StockSubView =
  | 'overview'
  | 'add'
  | 'edit'
  | 'details'
  | 'adjust'
  | 'history';

export type StockStatusFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export type StockSortOption =
  | 'recent'
  | 'name'
  | 'lowest_stock'
  | 'highest_stock';

export type AdjustmentReasonKey =
  | 'Opening Stock'
  | 'Stock Correction'
  | 'Damaged Goods'
  | 'Missing Stock'
  | 'Return'
  | 'Other';

export const ADJUSTMENT_REASONS: AdjustmentReasonKey[] = [
  'Stock Correction',
  'Damaged Goods',
  'Missing Stock',
  'Return',
  'Opening Stock',
  'Other',
];

export const DEFAULT_SHOP_CATEGORIES = [
  'Wiring & Accessories',
  'Lighting Items',
  'Electrical Appliances',
  'Other Electrical Items',
];

export interface ProductFormDraft {
  id?: string;
  name: string;
  brand: string;
  category: string;
  customCategory: string;
  modelOrVariant: string;
  quality: string;
  unit: string;
  description: string;
  costPriceRupees: string;
  sellPriceRupees: string;
  openingStock: string;
  lowStockThreshold: string;
  warrantyMonths: string;
  frontImageUri: string;
  backImageUri: string;
}