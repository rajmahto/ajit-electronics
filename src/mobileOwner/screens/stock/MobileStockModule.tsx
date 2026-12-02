import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowUpDown, Edit3, Plus, Search, X } from 'lucide-react-native';
import { useInventory } from '../../../context/InventoryContext';
import type { ProductCategoryKey } from '../../../utils/catalogImages';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import { StockSummaryGrid } from './StockSummaryGrid';
import { ProductFormModalView } from './ProductFormModalView';
import { ProductDetailsModalView } from './ProductDetailsModalView';
import { StockAdjustmentModalView } from './StockAdjustmentModalView';
import { StockHistoryModalView } from './StockHistoryModalView';
import {
  DEFAULT_SHOP_CATEGORIES,
  type AdjustmentReasonKey,
  type ProductFormDraft,
  type StockSortOption,
  type StockStatusFilter,
} from './types';

interface Props {
  tokens: MobileThemeTokens;
}

const createEmptyDraft = (): ProductFormDraft => ({
  name: '',
  brand: '',
  category: DEFAULT_SHOP_CATEGORIES[0],
  customCategory: '',
  modelOrVariant: '',
  quality: '',
  unit: 'pcs',
  description: '',
  costPriceRupees: '',
  sellPriceRupees: '',
  openingStock: '0',
  lowStockThreshold: '5',
  warrantyMonths: '12',
  frontImageUri: '',
  backImageUri: '',
});

const toContextCategoryKey = (
  categoryLabel: string,
  productName: string
): ProductCategoryKey => {
  const lower = `${categoryLabel} ${productName}`.toLowerCase();
  if (
    lower.includes('wire') ||
    lower.includes('switch') ||
    lower.includes('socket') ||
    lower.includes('mcb')
  ) {
    return 'wiring';
  }
  if (
    lower.includes('light') ||
    lower.includes('led') ||
    lower.includes('lamp')
  ) {
    return 'lighting';
  }
  if (
    lower.includes('appliance') ||
    lower.includes('fan') ||
    lower.includes('iron') ||
    lower.includes('kettle') ||
    lower.includes('heater') ||
    lower.includes('geyser')
  ) {
    return 'appliances';
  }
  return 'other';
};

export const MobileStockModule: React.FC<Props> = ({ tokens }) => {
  const { t } = useLanguage();
  const invCtx = useInventory() as any;

  const items: any[] = Array.isArray(invCtx?.items) ? invCtx.items : [];
  const transactions: any[] = Array.isArray(invCtx?.transactions)
    ? invCtx.transactions
    : [];
  const addNewProduct = invCtx?.addNewProduct;
  const recordPurchase = invCtx?.recordPurchase;
  const recordExpense = invCtx?.recordExpense;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<StockSortOption>('recent');

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');
  const [formDraft, setFormDraft] = useState<ProductFormDraft>(createEmptyDraft);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const summary = useMemo(() => {
    let totalUnits = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const it of items) {
      const stock = Number(it.currentStock || 0);
      const threshold = Number(it.lowStockThreshold ?? 5);
      totalUnits += Math.max(0, stock);
      if (stock <= 0) {
        outOfStockCount += 1;
      } else if (stock <= threshold) {
        lowStockCount += 1;
      }
    }

    return {
      totalProducts: items.length,
      totalUnits,
      lowStockCount,
      outOfStockCount,
    };
  }, [items]);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_SHOP_CATEGORIES);
    for (const it of items) {
      if (it.customCategory) set.add(String(it.customCategory));
      else if (it.category) set.add(String(it.category));
    }
    return ['ALL', ...Array.from(set)];
  }, [items]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = items.filter((it: any) => {
      const stock = Number(it.currentStock || 0);
      const threshold = Number(it.lowStockThreshold ?? 5);
      const displayCat = String(it.customCategory || it.category || '');

      if (statusFilter === 'in_stock' && stock <= 0) return false;
      if (statusFilter === 'low_stock' && (stock <= 0 || stock > threshold)) {
        return false;
      }
      if (statusFilter === 'out_of_stock' && stock > 0) return false;

      if (selectedCategory !== 'ALL' && displayCat !== selectedCategory) {
        return false;
      }

      if (!q) return true;
      const hay = `${it.name || ''} ${it.brand || ''} ${displayCat} ${it.modelOrVariant || ''}`.toLowerCase();
      return hay.includes(q);
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || ''))
      );
    }
    if (sortBy === 'lowest_stock') {
      return [...list].sort(
        (a, b) => Number(a.currentStock || 0) - Number(b.currentStock || 0)
      );
    }
    if (sortBy === 'highest_stock') {
      return [...list].sort(
        (a, b) => Number(b.currentStock || 0) - Number(a.currentStock || 0)
      );
    }
    return list;
  }, [items, search, statusFilter, selectedCategory, sortBy]);

  const cycleSort = () => {
    setSortBy((prev) =>
      prev === 'recent'
        ? 'name'
        : prev === 'name'
          ? 'lowest_stock'
          : prev === 'lowest_stock'
            ? 'highest_stock'
            : 'recent'
    );
  };

  const openAddForm = () => {
    setFormMode('add');
    setFormDraft(createEmptyDraft());
    setFormOpen(true);
  };

  const openEditForm = (product: any) => {
    const displayCat = String(product.customCategory || product.category || '');
    const isStandardCat = DEFAULT_SHOP_CATEGORIES.includes(displayCat);
    const existingPhoto = product.imageUri || '';
    const rawCostRs = Math.round(Number(product.costPricePaise || 0) / 100);
    const rawSellRs = Math.round(Number(product.sellPricePaise || 0) / 100);

    setFormMode('edit');
    setFormDraft({
      id: product.id,
      name: product.name || '',
      brand: product.brand || '',
      category: isStandardCat ? displayCat : 'Custom',
      customCategory: isStandardCat ? '' : displayCat,
      modelOrVariant: product.modelOrVariant || '',
      quality: product.quality || '',
      unit: product.unit || 'pcs',
      description: product.description || '',
      costPriceRupees: String(rawCostRs),
      sellPriceRupees: String(rawSellRs),
      openingStock: String(Number(product.currentStock || 0)),
      lowStockThreshold: String(Number(product.lowStockThreshold ?? 5)),
      warrantyMonths: String(Number(product.warrantyMonths ?? 12)),
      frontImageUri: existingPhoto,
      backImageUri: existingPhoto,
    });
    setDetailsOpen(false);
    setFormOpen(true);
  };

  const handleSaveProductForm = async (draft: ProductFormDraft) => {
    if (isSubmitting) return;

    const cleanName = draft.name.trim();
    const resolvedCategoryLabel =
      draft.category === 'Custom'
        ? draft.customCategory.trim()
        : draft.category.trim();
    const cleanUnit = draft.unit.trim() || 'pcs';
    const photoUri = draft.frontImageUri || draft.backImageUri || '';

    if (!cleanName) {
      Alert.alert(
        t('Product Name Required', 'प्रोडक्ट का नाम आवश्यक है'),
        t('Please enter product name.', 'कृपया प्रोडक्ट का नाम दर्ज करें।')
      );
      return;
    }

    if (!resolvedCategoryLabel) {
      Alert.alert(
        t('Category Required', 'श्रेणी आवश्यक है'),
        t(
          'Please select or enter a product category.',
          'कृपया श्रेणी चुनें या लिखें।'
        )
      );
      return;
    }

    if (!photoUri) {
      Alert.alert(
        t('Product Photo Required', 'प्रोडक्ट फोटो अनिवार्य है'),
        t(
          'Please capture or select a product photo before saving.',
          'सेव करने से पहले प्रोडक्ट की फोटो खींचें या चुनें।'
        )
      );
      return;
    }

    const costRs = parseFloat(draft.costPriceRupees || '0');
    const sellRs = parseFloat(draft.sellPriceRupees || '0');
    const openQty = Math.max(0, parseInt(draft.openingStock || '0', 10) || 0);
    const threshold = Math.max(
      0,
      parseInt(draft.lowStockThreshold || '5', 10) || 5
    );
    const warranty = Math.max(
      0,
      parseInt(draft.warrantyMonths || '0', 10) || 0
    );

    if (
      Number.isNaN(costRs) ||
      costRs < 0 ||
      Number.isNaN(sellRs) ||
      sellRs < 0
    ) {
      Alert.alert(
        t('Invalid Price', 'अमान्य कीमत'),
        t(
          'Cost and selling price must be 0 or higher.',
          'खरीद और बिक्री रेट 0 या उससे अधिक होना चाहिए।'
        )
      );
      return;
    }

    const categoryKey = toContextCategoryKey(resolvedCategoryLabel, cleanName);

    setIsSubmitting(true);

    try {
      if (formMode === 'add') {
        if (typeof addNewProduct === 'function') {
          addNewProduct({
            name: cleanName,
            brand: draft.brand.trim() || 'Generic',
            imageUri: photoUri,
            category: categoryKey,
            customCategory: resolvedCategoryLabel,
            quality: draft.quality.trim() || 'Standard Grade',
            unit: cleanUnit,
            costRupees: costRs,
            sellRupees: sellRs,
            openingStock: openQty,
            warrantyMonths: warranty,
          });
        }
      } else if (
        formMode === 'edit' &&
        draft.id &&
        typeof invCtx?.setItems === 'function'
      ) {
        invCtx.setItems((prev: any[]) =>
          prev.map((it) =>
            it.id === draft.id
              ? {
                  ...it,
                  name: cleanName,
                  brand: draft.brand.trim() || 'Generic',
                  imageUri: photoUri,
                  category: categoryKey,
                  customCategory: resolvedCategoryLabel,
                  quality: draft.quality.trim() || 'Standard Grade',
                  unit: cleanUnit,
                  costPricePaise: Math.round(costRs * 100),
                  sellPricePaise: Math.round(sellRs * 100),
                  warrantyMonths: warranty,
                  modelOrVariant: draft.modelOrVariant.trim(),
                  description: draft.description.trim(),
                  lowStockThreshold: threshold,
                  needsDetails: false,
                }
              : it
          )
        );
      }

      setFormOpen(false);
    } catch (err: any) {
      Alert.alert(
        t('Save Failed', 'सेव नहीं हो सका'),
        err?.message || t('Please try again.', 'कृपया पुनः प्रयास करें।')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplyStockChange = async (params: {
    productId: string;
    mode: 'add' | 'adjust';
    direction: 'in' | 'out';
    qty: number;
    rateRupees: number;
    reason: AdjustmentReasonKey;
    note: string;
  }) => {
    if (params.mode === 'add' && typeof recordPurchase === 'function') {
      recordPurchase(
        params.productId,
        params.qty,
        params.rateRupees,
        'Cash',
        params.note || 'Mobile Stock Addition'
      );
      return;
    }

    if (typeof invCtx?.setItems === 'function') {
      invCtx.setItems((prev: any[]) =>
        prev.map((it) => {
          if (it.id !== params.productId) return it;
          const cur = Number(it.currentStock || 0);
          const next =
            params.direction === 'in'
              ? cur + params.qty
              : Math.max(0, cur - params.qty);
          return { ...it, currentStock: next };
        })
      );
    }

    if (typeof recordExpense === 'function') {
      const target = items.find((i) => i.id === params.productId);
      const unitCostRs = Number(target?.costPricePaise || 0) / 100;
      recordExpense(
        `${params.reason} (${target?.name || params.productId})`,
        Math.round(params.qty * unitCostRs),
        'Cash',
        `${params.direction === 'in' ? '+' : '-'}${params.qty} ${target?.unit || 'pcs'} • ${params.note || params.reason}`
      );
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Stock & Inventory', 'स्टॉक व इन्वेंटरी')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {summary.totalProducts} {t('items', 'सामान')} • {summary.totalUnits}{' '}
            {t('units', 'यूनिट')}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={openAddForm}
          style={[styles.addBtn, { backgroundColor: tokens.accent }]}
        >
          <Plus size={17} color="#FFFFFF" />
          <Text style={styles.addBtnText}>
            {t('Add Product', 'नया प्रोडक्ट')}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.topStack}>
            <StockSummaryGrid
              tokens={tokens}
              totalProducts={summary.totalProducts}
              totalUnits={summary.totalUnits}
              lowStockCount={summary.lowStockCount}
              outOfStockCount={summary.outOfStockCount}
            />

            <View style={styles.searchRow}>
              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: tokens.cardBg,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              >
                <Search size={16} color={tokens.textMuted} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t(
                    'Search name, brand, model...',
                    'नाम, कंपनी या मॉडल खोजें...'
                  )}
                  placeholderTextColor={tokens.textMuted}
                  style={[styles.searchInput, { color: tokens.textPrimary }]}
                />
                {Boolean(search) && (
                  <TouchableOpacity onPress={() => setSearch('')}>
                    <X size={15} color={tokens.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                onPress={cycleSort}
                style={[
                  styles.sortBtn,
                  {
                    backgroundColor: tokens.cardBg,
                    borderColor: tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              >
                <ArrowUpDown size={16} color={tokens.textPrimary} />
              </TouchableOpacity>
            </View>

            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={
                [
                  { k: 'all', label: t('All', 'सभी') },
                  { k: 'in_stock', label: t('In Stock', 'उपलब्ध') },
                  { k: 'low_stock', label: t('Low Stock', 'कम स्टॉक') },
                  { k: 'out_of_stock', label: t('Out of Stock', 'स्टॉक खत्म') },
                ] as { k: StockStatusFilter; label: string }[]
              }
              keyExtractor={(f) => f.k}
              contentContainerStyle={styles.chipsRow}
              renderItem={({ item: f }) => {
                const active = statusFilter === f.k;
                return (
                  <TouchableOpacity
                    onPress={() => setStatusFilter(f.k)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? tokens.accent
                          : tokens.cardBg,
                        borderColor: active
                          ? tokens.accent
                          : tokens.cardBorder,
                        borderWidth: tokens.hairlineWidth,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: active ? '#FFFFFF' : tokens.textSecondary,
                        },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />

            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={categories}
              keyExtractor={(c) => c}
              contentContainerStyle={styles.chipsRow}
              renderItem={({ item: cat }) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? tokens.subtleBg
                          : tokens.cardBg,
                        borderColor: active
                          ? tokens.accent
                          : tokens.cardBorder,
                        borderWidth: tokens.hairlineWidth,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: active ? tokens.accent : tokens.textSecondary,
                        },
                      ]}
                    >
                      {cat === 'ALL'
                        ? t('All Categories', 'सभी श्रेणियां')
                        : cat}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        }
        renderItem={({ item }) => {
          const stock = Number(item.currentStock || 0);
          const threshold = Number(item.lowStockThreshold ?? 5);
          const isOut = stock <= 0;
          const isLow = !isOut && stock <= threshold;
          const photoUri = item.imageUri || '';
          const displayCat = String(item.customCategory || item.category || '');

          return (
            <DashboardCard tokens={tokens} style={styles.prodCard}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  setSelectedProduct(item);
                  setDetailsOpen(true);
                }}
                style={styles.prodRow}
              >
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    style={styles.thumb}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.thumbFallback,
                      { backgroundColor: tokens.subtleBg },
                    ]}
                  >
                    <Text
                      style={[styles.thumbLetter, { color: tokens.textMuted }]}
                    >
                      {String(item.name || 'P')[0].toUpperCase()}
                    </Text>
                  </View>
                )}

                <View style={{ flex: 1, gap: 3 }}>
                  <Text
                    numberOfLines={1}
                    style={[styles.prodName, { color: tokens.textPrimary }]}
                  >
                    {item.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.prodMeta, { color: tokens.textMuted }]}
                  >
                    {item.brand || 'Generic'} • {displayCat}
                  </Text>
                  <View style={styles.bottomMeta}>
                    <Text
                      style={[styles.priceText, { color: tokens.textPrimary }]}
                    >
                      {formatRupees(Number(item.sellPricePaise || 0), true)}
                    </Text>
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor: isOut
                            ? 'rgba(220,38,38,0.12)'
                            : isLow
                              ? 'rgba(217,119,6,0.12)'
                              : 'rgba(5,150,105,0.12)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          {
                            color: isOut
                              ? '#DC2626'
                              : isLow
                                ? '#D97706'
                                : '#059669',
                          },
                        ]}
                      >
                        {isOut
                          ? t('Out of Stock', 'स्टॉक खत्म')
                          : `${stock} ${item.unit || 'pcs'}`}
                      </Text>
                    </View>
                    {Boolean(item.needsDetails) && (
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: 'rgba(37,99,235,0.12)' },
                        ]}
                      >
                        <Text
                          style={[styles.badgeText, { color: tokens.accent }]}
                        >
                          {t('Details Pending', 'विवरण बाकी')}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => openEditForm(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={[
                    styles.editIconBtn,
                    { backgroundColor: tokens.subtleBg },
                  ]}
                >
                  <Edit3 size={15} color={tokens.textSecondary} />
                </TouchableOpacity>
              </TouchableOpacity>
            </DashboardCard>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyTitle, { color: tokens.textPrimary }]}>
              {t('No Products Matched', 'कोई प्रोडक्ट नहीं मिला')}
            </Text>
            <Text style={[styles.emptySub, { color: tokens.textMuted }]}>
              {t(
                'Try another search term or add a new product.',
                'अलग शब्द से खोजें या नया प्रोडक्ट जोड़ें।'
              )}
            </Text>
          </View>
        }
      />

      <ProductFormModalView
        visible={formOpen}
        mode={formMode}
        tokens={tokens}
        initialDraft={formDraft}
        availableCategories={categories.filter((c) => c !== 'ALL')}
        isSubmitting={isSubmitting}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveProductForm}
      />

      <ProductDetailsModalView
        visible={detailsOpen}
        tokens={tokens}
        product={selectedProduct}
        onClose={() => setDetailsOpen(false)}
        onEditProduct={(prod) => openEditForm(prod)}
        onOpenAdjustStock={(prod) => {
          setSelectedProduct(prod);
          setDetailsOpen(false);
          setAdjustOpen(true);
        }}
        onOpenHistory={(prod) => {
          setSelectedProduct(prod);
          setDetailsOpen(false);
          setHistoryOpen(true);
        }}
      />

      <StockAdjustmentModalView
        visible={adjustOpen}
        tokens={tokens}
        product={selectedProduct}
        onClose={() => setAdjustOpen(false)}
        onApplyStockChange={handleApplyStockChange}
      />

      <StockHistoryModalView
        visible={historyOpen}
        tokens={tokens}
        product={selectedProduct}
        transactions={transactions}
        onClose={() => setHistoryOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 10,
  },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  sub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  addBtn: {
    height: 40,
    paddingHorizontal: 13,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 120,
    gap: 10,
  },
  topStack: { gap: 12, marginBottom: 4 },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchBox: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13 },
  sortBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: { gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18 },
  chipText: { fontSize: 12, fontWeight: '700' },
  prodCard: { padding: 12 },
  prodRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 58, height: 58, borderRadius: 12 },
  thumbFallback: {
    width: 58,
    height: 58,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbLetter: { fontSize: 20, fontWeight: '800' },
  prodName: { fontSize: 14, fontWeight: '700' },
  prodMeta: { fontSize: 11.5 },
  bottomMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  priceText: { fontSize: 13.5, fontWeight: '800' },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7 },
  badgeText: { fontSize: 10.5, fontWeight: '700' },
  editIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: { paddingTop: 50, alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 12.5, textAlign: 'center' },
});