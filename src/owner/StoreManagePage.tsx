import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Plus, Package, Edit3, Trash2 } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useInventory } from '../context/InventoryContext';
import { getAutoProductPhoto, ProductCategoryKey } from '../utils/catalogImages';

export const StoreManagePage: React.FC = () => {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const invCtx = useInventory() as any;
  const { items, addNewProduct, deleteProduct, restockProduct } = invCtx || {};

  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategoryKey>('wiring');
  const [customCat, setCustomCat] = useState('');
  const [newQuality, setNewQuality] = useState('Standard');
  const [newUnit, setNewUnit] = useState('Piece');
  const [newCost, setNewCost] = useState('');
  const [newSell, setNewSell] = useState('');
  const [newStock, setNewStock] = useState('10');
  const [newWarranty, setNewWarranty] = useState('0');

  const handleAddProduct = () => {
    if (!newName.trim() || !newSell.trim()) {
      Alert.alert(
        t('Missing Details', 'अधूरी जानकारी'),
        t('Please enter product name and selling price.', 'कृपया सामान का नाम और बिक्री दर दर्ज करें।')
      );
      return;
    }

    const costRs = Number(newCost) || 0;
    const sellRs = Number(newSell) || 0;
    const opStock = Number(newStock) || 0;
    const wMonths = Number(newWarranty) || 0;

    addNewProduct({
      name: newName.trim(),
      brand: newBrand.trim() || 'Generic',
      imageUri: getAutoProductPhoto(newName.trim(), newCategory),
      category: newCategory,
      customCategory: newCategory === 'other' ? customCat.trim() || undefined : undefined,
      quality: newQuality.trim() || 'Standard',
      unit: newUnit.trim() || 'Piece',
      costRupees: Number.isFinite(costRs) ? costRs : 0,
      sellRupees: Number.isFinite(sellRs) ? sellRs : 0,
      openingStock: Number.isFinite(opStock) ? opStock : 0,
      warrantyMonths: Number.isFinite(wMonths) ? wMonths : 0,
    });

    setNewName('');
    setNewBrand('');
    setCustomCat('');
    setNewCost('');
    setNewSell('');
    setNewStock('10');
    setNewWarranty('0');

    Alert.alert(
      t('Product Added', 'सामान जुड़ गया'),
      t('New product saved to catalog successfully.', 'नया सामान सफलतापूर्वक कैटलॉग में जुड़ गया है।')
    );
  };

  const safeItems: any[] = Array.isArray(items) ? items : [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Add New Product Form Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <View style={styles.cardHeader}>
          <Package size={20} color="#2563EB" />
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('Add New Product', 'नया सामान जोड़ें')}
          </Text>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.textMuted }]}>
            {t('Product Name *', 'सामान का नाम *')}
          </Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
            ]}
            placeholder={t('e.g. Anchor Roma Switch', 'उदा. एंकर रोमा स्विच')}
            placeholderTextColor={colors.textMuted}
            value={newName}
            onChangeText={setNewName}
          />
        </View>

        <View style={styles.rowTwo}>
          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('Brand', 'ब्रांड')}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Generic / Havells"
              placeholderTextColor={colors.textMuted}
              value={newBrand}
              onChangeText={setNewBrand}
            />
          </View>

          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('Unit', 'इकाई')}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Piece / Coil / Meter"
              placeholderTextColor={colors.textMuted}
              value={newUnit}
              onChangeText={setNewUnit}
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.textMuted }]}>
            {t('Category', 'श्रेणी')}
          </Text>
          <View style={styles.categoryPills}>
            {(
              [
                { id: 'wiring', en: 'Wiring', hi: 'वायरिंग' },
                { id: 'lighting', en: 'Lighting', hi: 'लाइटिंग' },
                { id: 'appliances', en: 'Appliances', hi: 'उपकरण' },
                { id: 'other', en: 'Other', hi: 'अन्य' },
              ] as const
            ).map((cat) => {
              const active = newCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.pillBtn,
                    {
                      backgroundColor: active ? '#2563EB' : colors.background,
                      borderColor: active ? '#2563EB' : colors.border,
                    },
                  ]}
                  onPress={() => setNewCategory(cat.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : colors.text,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {t(cat.en, cat.hi)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {newCategory === 'other' && (
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('Custom Category', 'कस्टम श्रेणी')}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder={t('Enter category name', 'श्रेणी का नाम लिखें')}
              placeholderTextColor={colors.textMuted}
              value={customCat}
              onChangeText={setCustomCat}
            />
          </View>
        )}

        <View style={styles.rowTwo}>
          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('Cost Price ₹', 'लागत मूल्य ₹')}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={newCost}
              onChangeText={setNewCost}
            />
          </View>

          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('Selling Price ₹ *', 'बिक्री दर ₹ *')}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={newSell}
              onChangeText={setNewSell}
            />
          </View>
        </View>

        <View style={styles.rowTwo}>
          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('Opening Stock', 'शुरुआती स्टॉक')}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="10"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={newStock}
              onChangeText={setNewStock}
            />
          </View>

          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('Warranty (Months)', 'वारंटी (माह)')}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={newWarranty}
              onChangeText={setNewWarranty}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleAddProduct}
          activeOpacity={0.85}
        >
          <Plus size={16} color="#FFFFFF" />
          <Text style={styles.submitBtnText}>
            {t('Save Product', 'सामान सेव करें')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Catalog Items List Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          {t('Current Inventory', 'मौजूदा स्टॉक')} ({safeItems.length})
        </Text>

        <View style={{ gap: 10, marginTop: 10 }}>
          {safeItems.map((prod: any) => (
            <View
              key={prod.id}
              style={[
                styles.itemRow,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.itemName, { color: colors.text }]}>
                  {prod.name}
                </Text>
                <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                  {prod.brand} • {t('Rate:', 'दर:')} ₹{(prod.sellPricePaise || 0) / 100} •{' '}
                  {prod.warrantyMonths > 0
                    ? `${prod.warrantyMonths}M ${t('Warranty', 'वारंटी')}`
                    : t('No Warranty', 'बिना वारंटी')}
                </Text>
              </View>

              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    color: (prod.currentStock || 0) <= 5 ? '#D97706' : '#059669',
                  }}
                >
                  {prod.currentStock} {prod.unit}
                </Text>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {typeof restockProduct === 'function' && (
                    <TouchableOpacity
                      style={[styles.smallBtn, { borderColor: colors.border }]}
                      onPress={() => restockProduct(prod.id, 5)}
                    >
                      <Text style={[styles.smallBtnText, { color: colors.text }]}>
                        +5
                      </Text>
                    </TouchableOpacity>
                  )}

                  {typeof deleteProduct === 'function' && (
                    <TouchableOpacity
                      style={[styles.smallBtn, { borderColor: 'rgba(220, 38, 38, 0.3)' }]}
                      onPress={() => deleteProduct(prod.id)}
                    >
                      <Trash2 size={13} color="#DC2626" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0px 6px 18px rgba(9, 13, 22, 0.04)',
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 110,
    gap: 18,
  },
  card: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    ...cardShadow,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  formGroup: {
    gap: 5,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '600',
  },
  categoryPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillBtn: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  submitBtn: {
    height: 44,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  itemName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  itemMeta: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  smallBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});