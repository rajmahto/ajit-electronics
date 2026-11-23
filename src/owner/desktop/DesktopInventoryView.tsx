import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import {
  Package,
  Plus,
  LayoutGrid,
  Table as TableIcon,
  Search,
  Upload,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Tag,
  Building2,
  X,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';
import {
  SaasPalette,
  SaasCard,
  SaasPill,
  SaasButton,
  SaasField,
} from '../../components/SaasPrimitives';
import {
  pickPhotoFromDesktopFile,
  pickPhotoFromPhoneGallery,
  takePhotoWithPhoneCamera,
} from '../../utils/photoPicker';
import {
  getAutoProductPhoto,
  ProductCategoryKey,
  ELECTRICAL_40_CATEGORIES,
} from '../../utils/catalogImages';

const ALL_40_FLAT_ITEMS: { name: string; category: ProductCategoryKey }[] = [
  ...ELECTRICAL_40_CATEGORIES.wiringAndAccessories.map((n) => ({
    name: n,
    category: 'wiring' as ProductCategoryKey,
  })),
  ...ELECTRICAL_40_CATEGORIES.lightingItems.map((n) => ({
    name: n,
    category: 'lighting' as ProductCategoryKey,
  })),
  ...ELECTRICAL_40_CATEGORIES.electricalAppliances.map((n) => ({
    name: n,
    category: 'appliances' as ProductCategoryKey,
  })),
  ...ELECTRICAL_40_CATEGORIES.otherElectricalItems.map((n) => ({
    name: n,
    category: 'other' as ProductCategoryKey,
  })),
];

export const DesktopInventoryView: React.FC<{ palette: SaasPalette }> = ({
  palette,
}) => {
  const { t } = useLanguage();
  const { items, addNewProduct } = useInventory();
  const isWebDesktop = Platform.OS === 'web';

  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<'all' | ProductCategoryKey>('all');
  const [selectedStockFilter, setSelectedStockFilter] = useState<
    'all' | 'in_stock' | 'low_stock' | 'out_of_stock'
  >('all');

  // Add Product Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Havells');
  const [category, setCategory] = useState<ProductCategoryKey>('wiring');
  const [quality, setQuality] = useState('ISI / Heavy Grade');
  const [unit, setUnit] = useState('Piece');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stockQty, setStockQty] = useState('12');
  const [warrantyMonths, setWarrantyMonths] = useState('12');
  const [imageUri, setImageUri] = useState<string>(() =>
    getAutoProductPhoto('', 'wiring')
  );
  const [isManualPhoto, setIsManualPhoto] = useState(false);

  useEffect(() => {
    if (!isManualPhoto) {
      setImageUri(getAutoProductPhoto(name, category));
    }
  }, [name, category, isManualPhoto]);

  const handleSelectPreloadedItem = (item: {
    name: string;
    category: ProductCategoryKey;
  }) => {
    setName(item.name);
    setCategory(item.category);
    setIsManualPhoto(false);
  };

  const handleDesktopFilePick = async () => {
    const uri = await pickPhotoFromDesktopFile();
    if (uri) {
      setImageUri(uri);
      setIsManualPhoto(true);
    }
  };

  const handlePhoneCamera = async () => {
    const uri = await takePhotoWithPhoneCamera();
    if (uri) {
      setImageUri(uri);
      setIsManualPhoto(true);
    }
  };

  const handlePhoneGallery = async () => {
    const uri = await pickPhotoFromPhoneGallery();
    if (uri) {
      setImageUri(uri);
      setIsManualPhoto(true);
    }
  };

  const handleSaveProduct = () => {
    const cNum = Number(costPrice);
    const sNum = Number(sellPrice);
    const stNum = Number(stockQty);
    const wNum = Number(warrantyMonths);

    if (
      !name.trim() ||
      !Number.isFinite(cNum) ||
      cNum <= 0 ||
      !Number.isFinite(sNum) ||
      sNum <= 0
    ) {
      Alert.alert(
        t('Missing Product Info', 'सामान की जानकारी अधूरी है'),
        t(
          'Please enter product name, purchase cost and selling price.',
          'कृपया प्रोडक्ट का नाम, खरीद रेट और बिक्री रेट भरें।'
        )
      );
      return;
    }

    const finalPhoto =
      imageUri && imageUri.trim().length > 0
        ? imageUri.trim()
        : getAutoProductPhoto(name, category);

    addNewProduct({
      name: name.trim(),
      brand: brand.trim() || 'Generic',
      imageUri: finalPhoto,
      category,
      quality: quality.trim() || 'Standard Grade',
      unit: unit.trim() || 'Piece',
      costRupees: cNum,
      sellRupees: sNum,
      openingStock: Number.isFinite(stNum) ? stNum : 0,
      warrantyMonths: Number.isFinite(wNum) ? wNum : 0,
    });

    setName('');
    setCostPrice('');
    setSellPrice('');
    setStockQty('12');
    setIsManualPhoto(false);
    setImageUri(getAutoProductPhoto('', category));

    Alert.alert(
      t('Product Saved', 'सामान सुरक्षित हुआ'),
      t('Inventory stock ledger updated.', 'इन्वेंट्री स्टॉक अपडेट हो गया।')
    );
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((it) => {
      const catMatch = selectedCat === 'all' || it.category === selectedCat;
      if (!catMatch) return false;

      if (selectedStockFilter === 'out_of_stock' && it.currentStock !== 0)
        return false;
      if (
        selectedStockFilter === 'low_stock' &&
        (it.currentStock === 0 || it.currentStock > 5)
      )
        return false;
      if (selectedStockFilter === 'in_stock' && it.currentStock <= 5)
        return false;

      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.brand.toLowerCase().includes(q) ||
        it.quality.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, selectedCat, selectedStockFilter]);

  const summary = useMemo(() => {
    const totalProducts = items.length;
    const totalUnits = items.reduce((s, i) => s + i.currentStock, 0);
    const lowStock = items.filter((i) => i.currentStock > 0 && i.currentStock <= 5).length;
    const outOfStock = items.filter((i) => i.currentStock === 0).length;
    const valuationPaise = items.reduce(
      (s, i) => s + i.currentStock * i.costPricePaise,
      0
    );
    return { totalProducts, totalUnits, lowStock, outOfStock, valuationPaise };
  }, [items]);

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <View style={styles.container}>
      {/* 5 Top Summary Metrics */}
      <View style={styles.metricGrid}>
        <SaasCard palette={palette} style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: palette.muted }]}>
            {t('Total Products', 'कुल सामान')}
          </Text>
          <Text style={[styles.metricValue, { color: palette.text }]}>
            {summary.totalProducts}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: palette.muted }]}>
            {t('Total Stock Units', 'कुल स्टॉक नग')}
          </Text>
          <Text style={[styles.metricValue, { color: palette.blue }]}>
            {summary.totalUnits}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: palette.muted }]}>
            {t('Low Stock', 'कम स्टॉक')}
          </Text>
          <Text style={[styles.metricValue, { color: palette.warning }]}>
            {summary.lowStock}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: palette.muted }]}>
            {t('Out of Stock', 'स्टॉक खत्म')}
          </Text>
          <Text style={[styles.metricValue, { color: palette.error }]}>
            {summary.outOfStock}
          </Text>
        </SaasCard>

        <SaasCard palette={palette} style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: palette.muted }]}>
            {t('Stock Valuation', 'स्टॉक मूल्यांकन')}
          </Text>
          <Text style={[styles.metricValue, { color: palette.success }]}>
            {formatINR(summary.valuationPaise)}
          </Text>
        </SaasCard>
      </View>

      {/* Add Product Drawer/Section */}
      <SaasCard palette={palette}>
        <View style={styles.cardHeader}>
          <View style={styles.headerTitleWrap}>
            <Package size={18} color={palette.blue} />
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('Add Product & Stock Entry', 'नया सामान व स्टॉक दर्ज करें')}
            </Text>
          </View>
          <SaasPill
            label={t('40 Categories Linked', '40 कैटेगरी लिंक्ड')}
            tone="info"
            palette={palette}
          />
        </View>

        {/* 40 Preloaded Items Quick Strip */}
        <View style={styles.preloadedWrap}>
          <Text style={[styles.sectionSubtitle, { color: palette.muted }]}>
            {t(
              'Quick Select from 40 Electrical Items:',
              '40 मुख्य बिजली सामान में से तुरंत चुनें:'
            )}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.preloadedScroll}
          >
            {ALL_40_FLAT_ITEMS.map((pi) => {
              const active = name === pi.name;
              return (
                <TouchableOpacity
                  key={pi.name}
                  style={[
                    styles.quickPill,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => handleSelectPreloadedItem(pi)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {pi.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Product Photo Selector Row */}
        <View style={[styles.photoBar, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
          <Image
            source={{ uri: imageUri || getAutoProductPhoto(name, category) }}
            style={styles.photoPreview}
            resizeMode="cover"
          />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[styles.photoHelp, { color: palette.muted }]}>
              {isWebDesktop
                ? t(
                    'Photo auto-matched from catalog. You can also upload a custom image from your PC.',
                    'सामान के नाम से फ़ोटो अपने आप आ जाएगी, या PC से अपनी फ़ोटो अपलोड करें।'
                  )
                : t(
                    'Photo auto-matched. You can click with camera or choose from gallery.',
                    'फ़ोटो अपने आप आ जाएगी, या कैमरे / गैलरी से चुनें।'
                  )}
            </Text>
            <View style={styles.actionRow}>
              {isWebDesktop ? (
                <SaasButton
                  title={t('Upload from PC', 'PC से फ़ाइल चुनें')}
                  icon={<Upload size={14} color="#FFFFFF" />}
                  onPress={handleDesktopFilePick}
                  palette={palette}
                  style={{ height: 38, paddingVertical: 0 }}
                />
              ) : (
                <>
                  <SaasButton
                    title={t('Camera', 'कैमरा')}
                    icon={<Camera size={14} color="#FFFFFF" />}
                    onPress={handlePhoneCamera}
                    palette={palette}
                    style={{ height: 38, paddingVertical: 0 }}
                  />
                  <SaasButton
                    title={t('Gallery', 'गैलरी')}
                    variant="secondary"
                    icon={<ImageIcon size={14} color={palette.text} />}
                    onPress={handlePhoneGallery}
                    palette={palette}
                    style={{ height: 38, paddingVertical: 0 }}
                  />
                </>
              )}
            </View>
          </View>
        </View>

        {/* Form Inputs Grid */}
        <View style={styles.formGrid}>
          <SaasField
            label={t('Product Name', 'सामान का नाम')}
            placeholder={t('e.g. Ceiling Fan 1200mm', 'जैसे सीलिंग फैन 1200mm')}
            value={name}
            onChangeText={(txt) => {
              setName(txt);
              setIsManualPhoto(false);
            }}
            palette={palette}
            containerStyle={{ flex: 1.5, minWidth: 220 }}
            required
          />

          <SaasField
            label={t('Brand / Company', 'ब्रांड / कंपनी')}
            placeholder={t('e.g. Havells, Polycab', 'जैसे हैवेल्स, पॉलीकैब')}
            value={brand}
            onChangeText={setBrand}
            palette={palette}
            containerStyle={{ flex: 1, minWidth: 160 }}
          />

          <SaasField
            label={t('Quality / Grade', 'क्वालिटी / ग्रेड')}
            placeholder={t('e.g. Heavy Duty, ISI', 'जैसे हैवी ड्यूटी, ISI')}
            value={quality}
            onChangeText={setQuality}
            palette={palette}
            containerStyle={{ flex: 1, minWidth: 160 }}
          />
        </View>

        {/* Categories Selector */}
        <View style={styles.categoryRow}>
          {(
            [
              { id: 'wiring', en: 'Wiring & Accessories', hi: 'वायरिंग' },
              { id: 'lighting', en: 'Lighting Items', hi: 'लाइटिंग' },
              { id: 'appliances', en: 'Electrical Appliances', hi: 'उपकरण' },
              { id: 'other', en: 'Other Electrical Items', hi: 'अन्य' },
            ] as const
          ).map((c) => {
            const active = category === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.catTab,
                  {
                    backgroundColor: active ? palette.blue : palette.cardSub,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => {
                  setCategory(c.id);
                  setIsManualPhoto(false);
                }}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : palette.text,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {t(c.en, c.hi)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Pricing, Quantity & Warranty Fields */}
        <View style={styles.formGrid}>
          <SaasField
            label={t('Purchase Cost (₹)', 'खरीद रेट (₹)')}
            placeholder="0"
            keyboardType="numeric"
            value={costPrice}
            onChangeText={setCostPrice}
            palette={palette}
            containerStyle={{ flex: 1, minWidth: 120 }}
            required
          />

          <SaasField
            label={t('Selling Price (₹)', 'बिक्री रेट (₹)')}
            placeholder="0"
            keyboardType="numeric"
            value={sellPrice}
            onChangeText={setSellPrice}
            palette={palette}
            containerStyle={{ flex: 1, minWidth: 120 }}
            required
          />

          <SaasField
            label={t('Initial Stock', 'आरंभिक स्टॉक')}
            placeholder="12"
            keyboardType="numeric"
            value={stockQty}
            onChangeText={setStockQty}
            palette={palette}
            containerStyle={{ flex: 0.9, minWidth: 100 }}
          />

          <SaasField
            label={t('Unit', 'यूनिट')}
            placeholder="Piece / Coil"
            value={unit}
            onChangeText={setUnit}
            palette={palette}
            containerStyle={{ flex: 0.9, minWidth: 100 }}
          />

          <SaasField
            label={t('Warranty (Months)', 'वारंटी (महीने)')}
            placeholder="12"
            keyboardType="numeric"
            value={warrantyMonths}
            onChangeText={setWarrantyMonths}
            palette={palette}
            containerStyle={{ flex: 1, minWidth: 110 }}
          />

          <View style={{ justifyContent: 'flex-end', minWidth: 140 }}>
            <SaasButton
              title={t('Save to Stock', 'स्टॉक में जोड़ें')}
              icon={<Plus size={16} color="#FFFFFF" />}
              onPress={handleSaveProduct}
              palette={palette}
              style={{ height: 44 }}
            />
          </View>
        </View>
      </SaasCard>

      {/* Product Catalog with Table & Card View Toggle */}
      <SaasCard palette={palette}>
        <View style={styles.filterTopBar}>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              {t('Inventory Catalog', 'स्टॉक सूची')} ({filteredItems.length})
            </Text>
          </View>

          {/* Table / Card Toggle Buttons */}
          <View style={[styles.toggleWrap, { borderColor: palette.border }]}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                viewMode === 'table' && { backgroundColor: palette.blue },
              ]}
              onPress={() => setViewMode('table')}
            >
              <TableIcon
                size={16}
                color={viewMode === 'table' ? '#FFFFFF' : palette.muted}
              />
              <Text
                style={{
                  color: viewMode === 'table' ? '#FFFFFF' : palette.text,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {t('Table', 'टेबल')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toggleBtn,
                viewMode === 'card' && { backgroundColor: palette.blue },
              ]}
              onPress={() => setViewMode('card')}
            >
              <LayoutGrid
                size={16}
                color={viewMode === 'card' ? '#FFFFFF' : palette.muted}
              />
              <Text
                style={{
                  color: viewMode === 'card' ? '#FFFFFF' : palette.text,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {t('Cards', 'कार्ड')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Filter & Search Bar */}
        <View style={styles.filterControls}>
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Search size={16} color={palette.muted} />
            <SaasField
              placeholder={t(
                'Search item by name, brand, quality or SKU...',
                'नाम, ब्रांड या क्वालिटी से खोजें...'
              )}
              value={searchQuery}
              onChangeText={setSearchQuery}
              palette={palette}
              containerStyle={{ flex: 1 }}
              style={{ height: 40, borderWidth: 0, backgroundColor: 'transparent' }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={15} color={palette.muted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Stock Filter Pills */}
          <View style={styles.stockFilterPills}>
            {(
              [
                { id: 'all', en: 'All Items', hi: 'सभी' },
                { id: 'in_stock', en: 'In Stock', hi: 'उपलब्ध' },
                { id: 'low_stock', en: 'Low Stock', hi: 'कम स्टॉक' },
                { id: 'out_of_stock', en: 'Out of Stock', hi: 'खत्म' },
              ] as const
            ).map((f) => {
              const active = selectedStockFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setSelectedStockFilter(f.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {t(f.en, f.hi)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Table View */}
        {viewMode === 'table' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.tableWrap}>
              <View style={[styles.tableHeaderRow, { backgroundColor: palette.cardSub, borderColor: palette.border }]}>
                <Text style={[styles.th, { width: 50, color: palette.muted }]}>#</Text>
                <Text style={[styles.th, { width: 220, color: palette.muted }]}>{t('Product', 'सामान')}</Text>
                <Text style={[styles.th, { width: 120, color: palette.muted }]}>{t('Category', 'कैटेगरी')}</Text>
                <Text style={[styles.th, { width: 110, color: palette.muted }]}>{t('Brand', 'कंपनी')}</Text>
                <Text style={[styles.th, { width: 100, color: palette.muted }]}>{t('Cost', 'खरीद')}</Text>
                <Text style={[styles.th, { width: 100, color: palette.muted }]}>{t('Selling', 'बिक्री')}</Text>
                <Text style={[styles.th, { width: 100, color: palette.muted }]}>{t('Stock', 'स्टॉक')}</Text>
                <Text style={[styles.th, { width: 110, color: palette.muted }]}>{t('Warranty', 'वारंटी')}</Text>
                <Text style={[styles.th, { width: 120, color: palette.muted }]}>{t('Status', 'स्थिति')}</Text>
              </View>

              {filteredItems.map((it, idx) => {
                const isOut = it.currentStock === 0;
                const isLow = it.currentStock > 0 && it.currentStock <= 5;
                const tone = isOut ? 'red' : isLow ? 'orange' : 'green';
                const label = isOut
                  ? t('Out of Stock', 'खत्म')
                  : isLow
                  ? t('Low Stock', 'कम')
                  : t('In Stock', 'उपलब्ध');

                return (
                  <View
                    key={it.id}
                    style={[
                      styles.tableRow,
                      {
                        borderBottomColor: palette.border,
                        backgroundColor:
                          idx % 2 === 0 ? palette.card : palette.cardSub,
                      },
                    ]}
                  >
                    <Text style={[styles.td, { width: 50, color: palette.muted }]}>
                      {idx + 1}
                    </Text>

                    <View style={[styles.tdProduct, { width: 220 }]}>
                      <Image
                        source={{
                          uri:
                            it.imageUri ||
                            getAutoProductPhoto(it.name, it.category),
                        }}
                        style={styles.tableThumb}
                        resizeMode="cover"
                      />
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={[styles.tableItemName, { color: palette.text }]}>
                          {it.name}
                        </Text>
                        <Text style={[styles.tableItemQuality, { color: palette.muted }]}>
                          {it.quality}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.td, { width: 120, color: palette.text }]}>
                      {it.category.toUpperCase()}
                    </Text>

                    <Text style={[styles.td, { width: 110, color: palette.blue, fontWeight: '700' }]}>
                      {it.brand}
                    </Text>

                    <Text style={[styles.td, { width: 100, color: palette.muted }]}>
                      ₹{it.costPricePaise / 100}
                    </Text>

                    <Text style={[styles.td, { width: 100, color: palette.text, fontWeight: '800' }]}>
                      ₹{it.sellPricePaise / 100}
                    </Text>

                    <Text style={[styles.td, { width: 100, color: palette.text, fontWeight: '700' }]}>
                      {it.currentStock} {it.unit}
                    </Text>

                    <Text style={[styles.td, { width: 110, color: palette.muted }]}>
                      {it.warrantyMonths > 0
                        ? `${it.warrantyMonths} ${t('Mo', 'माह')}`
                        : t('None', 'नहीं')}
                    </Text>

                    <View style={{ width: 120 }}>
                      <SaasPill label={label} tone={tone} palette={palette} />
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          /* Card View */
          <View style={styles.cardGrid}>
            {filteredItems.map((it) => {
              const isOut = it.currentStock === 0;
              const isLow = it.currentStock > 0 && it.currentStock <= 5;
              const tone = isOut ? 'red' : isLow ? 'orange' : 'green';
              const label = isOut
                ? t('Out of Stock', 'खत्म')
                : isLow
                ? t('Low Stock', 'कम')
                : t('In Stock', 'उपलब्ध');

              return (
                <View
                  key={it.id}
                  style={[
                    styles.productItemCard,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <Image
                      source={{
                        uri:
                          it.imageUri ||
                          getAutoProductPhoto(it.name, it.category),
                      }}
                      style={styles.cardThumb}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ color: palette.blue, fontSize: 11, fontWeight: '800' }}>
                        {it.brand}
                      </Text>
                      <Text numberOfLines={1} style={[styles.cardItemTitle, { color: palette.text }]}>
                        {it.name}
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 11 }}>
                        {it.quality}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.cardBottomRow}>
                    <View>
                      <Text style={[styles.cardPrice, { color: palette.text }]}>
                        ₹{it.sellPricePaise / 100}
                      </Text>
                      <Text style={{ color: palette.muted, fontSize: 10.5 }}>
                        {t('Cost:', 'खरीद:')} ₹{it.costPricePaise / 100}
                      </Text>
                    </View>
                    <SaasPill label={`${label} (${it.currentStock} ${it.unit})`} tone={tone} palette={palette} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SaasCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  metricCard: {
    flex: 1,
    minWidth: 180,
    padding: 16,
    gap: 4,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  preloadedWrap: {
    gap: 8,
  },
  preloadedScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  photoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  photoPreview: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#0F172A',
  },
  photoHelp: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'flex-end',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catTab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  toggleWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'center',
  },
  searchWrap: {
    flex: 1,
    minWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  stockFilterPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  tableWrap: {
    minWidth: 980,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  th: {
    fontSize: 12,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  td: {
    fontSize: 13,
  },
  tdProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tableThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#0F172A',
  },
  tableItemName: {
    fontSize: 13,
    fontWeight: '700',
  },
  tableItemQuality: {
    fontSize: 11,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  productItemCard: {
    width: 280,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardThumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#0F172A',
  },
  cardItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  cardDivider: {
    height: 1,
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardPrice: {
    fontSize: 15,
    fontWeight: '800',
  },
});