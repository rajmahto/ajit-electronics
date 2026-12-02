import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Minus, Plus, Search, X } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import { DashboardCard } from '../../components/common/DashboardCard';
import type { MobileCartItem } from './types';

interface Props {
  tokens: MobileThemeTokens;
  items: any[];
  cart: MobileCartItem[];
  onAddToCart: (item: any) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onProceedToCart: () => void;
}

export const ProductCatalogStep: React.FC<Props> = ({
  tokens,
  items,
  cart,
  onAddToCart,
  onUpdateQty,
  onProceedToCart,
}) => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it: any) => {
      if (it.category) set.add(it.category);
    });
    return ['ALL', ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it: any) => {
      const matchCat = selectedCategory === 'ALL' || it.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      const name = String(it.name || '').toLowerCase();
      const brand = String(it.brand || '').toLowerCase();
      const cat = String(it.category || '').toLowerCase();
      return name.includes(q) || brand.includes(q) || cat.includes(q);
    });
  }, [items, search, selectedCategory]);

  const cartMap = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((c) => map.set(c.productId, c.qty));
    return map;
  }, [cart]);

  const totalCartCount = useMemo(() => {
    return cart.reduce((sum, c) => sum + c.qty, 0);
  }, [cart]);

  const totalCartPaise = useMemo(() => {
    return cart.reduce((sum, c) => sum + c.qty * c.sellPricePaise, 0);
  }, [cart]);

  const renderProduct = ({ item }: { item: any }) => {
    const stock = Number(item.currentStock || 0);
    const isOut = stock <= 0;
    const isLow = stock > 0 && stock <= 5;
    const currentQtyInCart = cartMap.get(item.id) || 0;

    return (
      <DashboardCard tokens={tokens} style={styles.productCard}>
        {item.imageUri ? (
          <Image source={{ uri: item.imageUri }} style={styles.prodImg} resizeMode="cover" />
        ) : (
          <View style={[styles.prodImgFallback, { backgroundColor: tokens.subtleBg }]}>
            <Text style={[styles.fallbackInitial, { color: tokens.textMuted }]}>
              {String(item.name || 'P')[0].toUpperCase()}
            </Text>
          </View>
        )}

        <View style={{ gap: 2 }}>
          <Text numberOfLines={1} style={[styles.prodName, { color: tokens.textPrimary }]}>
            {item.name}
          </Text>
          <Text numberOfLines={1} style={[styles.prodBrand, { color: tokens.textMuted }]}>
            {item.brand || 'Generic'} • {item.category}
          </Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={[styles.prodPrice, { color: tokens.textPrimary }]}>
            {formatRupees(Number(item.sellPricePaise || 0), true)}
          </Text>
          <View
            style={[
              styles.stockBadge,
              {
                backgroundColor: isOut
                  ? 'rgba(220, 38, 38, 0.12)'
                  : isLow
                    ? 'rgba(217, 119, 6, 0.12)'
                    : 'rgba(5, 150, 105, 0.12)',
              },
            ]}
          >
            <Text
              style={[
                styles.stockText,
                { color: isOut ? '#DC2626' : isLow ? '#D97706' : '#059669' },
              ]}
            >
              {isOut ? t('Out of stock', 'खत्म') : `${stock} ${item.unit || 'pcs'}`}
            </Text>
          </View>
        </View>

        {isOut ? (
          <View style={[styles.disabledBtn, { backgroundColor: tokens.subtleBg }]}>
            <Text style={[styles.disabledBtnText, { color: tokens.textMuted }]}>
              {t('Unavailable', 'अनुपलब्ध')}
            </Text>
          </View>
        ) : currentQtyInCart > 0 ? (
          <View style={[styles.qtyControlRow, { borderColor: tokens.cardBorder, borderWidth: tokens.hairlineWidth }]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => onUpdateQty(item.id, -1)}
              style={styles.qtyBtn}
            >
              <Minus size={14} color={tokens.textPrimary} />
            </TouchableOpacity>

            <Text style={[styles.qtyVal, { color: tokens.textPrimary }]}>
              {currentQtyInCart}
            </Text>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => onUpdateQty(item.id, 1)}
              disabled={currentQtyInCart >= stock}
              style={[styles.qtyBtn, currentQtyInCart >= stock && { opacity: 0.3 }]}
            >
              <Plus size={14} color={tokens.textPrimary} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onAddToCart(item)}
            style={[styles.addBtn, { backgroundColor: tokens.accent }]}
          >
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.addBtnText}>{t('Add', 'जोड़ें')}</Text>
          </TouchableOpacity>
        )}
      </DashboardCard>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchSection}>
        <View style={[styles.searchBox, { backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder, borderWidth: tokens.hairlineWidth }]}>
          <Search size={17} color={tokens.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('Search products by name, brand...', 'सामान या कंपनी खोजें...')}
            placeholderTextColor={tokens.textMuted}
            style={[styles.searchInput, { color: tokens.textPrimary }]}
          />
          {Boolean(search) && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={16} color={tokens.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Categories Chips */}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={(cat) => cat}
          contentContainerStyle={styles.catList}
          renderItem={({ item: cat }) => {
            const isSel = selectedCategory === cat;
            return (
              <TouchableOpacity
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: isSel ? tokens.accent : tokens.cardBg,
                    borderColor: isSel ? tokens.accent : tokens.cardBorder,
                    borderWidth: tokens.hairlineWidth,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catText,
                    { color: isSel ? '#FFFFFF' : tokens.textSecondary, fontWeight: isSel ? '700' : '600' },
                  ]}
                >
                  {cat === 'ALL' ? t('All Products', 'सभी सामान') : cat}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Product Grid */}
      <FlatList
        data={filteredItems}
        keyExtractor={(it) => it.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.gridContent}
        showsVerticalScrollIndicator={false}
        renderItem={renderProduct}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyTitle, { color: tokens.textPrimary }]}>
              {t('No Products Found', 'कोई सामान नहीं मिला')}
            </Text>
            <Text style={[styles.emptySub, { color: tokens.textMuted }]}>
              {t('Try adjusting your search query or category filters.', 'खोज शब्द या श्रेणी बदलकर पुनः प्रयास करें।')}
            </Text>
          </View>
        }
      />

      {/* Floating Bottom Cart Bar */}
      {totalCartCount > 0 && (
        <View style={styles.floatingBarWrap}>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onProceedToCart}
            style={[styles.cartSummaryBar, { backgroundColor: tokens.accent }]}
          >
            <View style={{ gap: 2 }}>
              <Text style={styles.barItemCount}>
                {totalCartCount} {t('Items in Bill', 'सामान बिल में')}
              </Text>
              <Text style={styles.barTotalText}>{formatRupees(totalCartPaise, true)}</Text>
            </View>

            <View style={styles.reviewBtnPill}>
              <Text style={styles.reviewBtnText}>{t('Review Bill', 'बिल देखें')}</Text>
              <Check size={16} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchSection: {
    paddingHorizontal: 18,
    gap: 10,
    marginBottom: 8,
  },
  searchBox: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
  },
  catList: {
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
  },
  catText: {
    fontSize: 12,
  },
  gridContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 160,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  productCard: {
    width: '48.2%',
    padding: 12,
    gap: 8,
  },
  prodImg: {
    width: '100%',
    height: 94,
    borderRadius: 12,
  },
  prodImgFallback: {
    width: '100%',
    height: 94,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackInitial: {
    fontSize: 32,
    fontWeight: '800',
  },
  prodName: {
    fontSize: 13,
    fontWeight: '700',
  },
  prodBrand: {
    fontSize: 11,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  prodPrice: {
    fontSize: 14,
    fontWeight: '800',
  },
  stockBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stockText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  addBtn: {
    height: 38,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  disabledBtn: {
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  qtyControlRow: {
    height: 38,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  emptyContainer: {
    paddingTop: 60,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  floatingBarWrap: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 84, // elevated so it sits above the FloatingDock
    zIndex: 60,
  },
  cartSummaryBar: {
    height: 56,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
  barItemCount: {
    color: '#E0E7FF',
    fontSize: 11,
    fontWeight: '600',
  },
  barTotalText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  reviewBtnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  reviewBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});