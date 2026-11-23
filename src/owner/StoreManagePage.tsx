import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  Receipt,
  Plus,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  ShieldCheck,
  Award,
} from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import {
  useInventory,
  SummaryPeriod,
  PaymentMode,
} from '../context/InventoryContext';

const getTodayIsoDate = (): string => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const StoreManagePage: React.FC = () => {
  const { t } = useLanguage();
  const { colors, setRoute, isShopOpen, toggleShopOpen } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const {
    items,
    sortedByTopSold,
    bills,
    recordSaleAndBill,
    addNewProduct,
    getSalesSummary,
    isWarrantyExpired,
  } = useInventory();

  const [period, setPeriod] = useState<SummaryPeriod>('today');
  const [catFilter, setCatFilter] = useState<
    'all' | 'wiring' | 'lighting' | 'appliances' | 'other'
  >('all');

  // Instant Billing Form state
  const [selectedProdId, setSelectedProdId] = useState<string>(items[0]?.id || 'p1');
  const activeProd = items.find((i) => i.id === selectedProdId) || items[0];

  const [billDate, setBillDate] = useState<string>(getTodayIsoDate());
  const [billQty, setBillQty] = useState<string>('1');
  const [billRate, setBillRate] = useState<string>(
    activeProd ? String(activeProd.sellPricePaise / 100) : ''
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [custName, setCustName] = useState<string>('');
  const [custPhone, setCustPhone] = useState<string>('');
  const [billWarrantyMonths, setBillWarrantyMonths] = useState<string>(
    activeProd ? String(activeProd.warrantyMonths) : '0'
  );

  // Sync default price & warranty whenever product changes (still editable on point)
  useEffect(() => {
    if (activeProd) {
      setBillRate(String(activeProd.sellPricePaise / 100));
      setBillWarrantyMonths(String(activeProd.warrantyMonths));
    }
  }, [activeProd]);

  // New Product listing state
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('Havells');
  const [newQuality, setNewQuality] = useState('ISI / Heavy Grade');
  const [newCat, setNewCat] = useState<'wiring' | 'lighting' | 'appliances' | 'other'>('wiring');
  const [newUnit, setNewUnit] = useState('Piece');
  const [newCost, setNewCost] = useState('');
  const [newSell, setNewSell] = useState('');
  const [newOpening, setNewOpening] = useState('10');
  const [newWarranty, setNewWarranty] = useState('12');

  const summary = getSalesSummary(period);

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const handleConfirmSale = () => {
    if (!activeProd) return;
    const qty = Number(billQty);
    const rate = Number(billRate);
    const wMonths = Number(billWarrantyMonths);

    const res = recordSaleAndBill({
      productId: activeProd.id,
      qty,
      sellRateRupees: rate,
      paymentMode,
      billDateInput: billDate,
      customerName: custName,
      customerPhone: custPhone,
      warrantyMonths: Number.isFinite(wMonths) ? wMonths : 0,
    });

    if (!res.ok) {
      Alert.alert(t('Sale Error', 'बिक्री त्रुटि'), res.message || '');
      return;
    }

    setCustName('');
    setCustPhone('');
    setBillQty('1');

    Alert.alert(
      t('Sale Confirmed', 'बिक्री कन्फर्म हुई'),
      `${res.bill?.billNo} • ${res.bill?.productName} × ${res.bill?.qty}\n${t('Mode:', 'भुगतान:')} ${res.bill?.paymentMode} • ${t('Date:', 'तारीख:')} ${res.bill?.purchasedDateLabel}\n${t('Total:', 'कुल:')} ${formatINR(res.bill?.totalPaise || 0)}`
    );
  };

  const handleAddItem = () => {
    const cost = Number(newCost);
    const sell = Number(newSell);
    const opening = Number(newOpening);
    const wMonths = Number(newWarranty);

    if (
      !newName.trim() ||
      !Number.isFinite(cost) ||
      cost <= 0 ||
      !Number.isFinite(sell) ||
      sell <= 0
    ) {
      Alert.alert(
        t('Missing Item Info', 'सामान की जानकारी अधूरी है'),
        t('Enter item name, cost price and selling price.', 'सामान का नाम, खरीद रेट और बिक्री रेट डालें।')
      );
      return;
    }

    addNewProduct({
      name: newName,
      brand: newBrand,
      category: newCat,
      quality: newQuality,
      unit: newUnit,
      costRupees: cost,
      sellRupees: sell,
      openingStock: Number.isFinite(opening) ? opening : 0,
      warrantyMonths: Number.isFinite(wMonths) ? wMonths : 0,
    });

    setNewName('');
    setNewCost('');
    setNewSell('');
    setNewOpening('10');

    Alert.alert(
      t('Product Listed', 'प्रोडक्ट जुड़ गया'),
      t('Stock & catalog updated live.', 'स्टॉक और लिस्ट अपडेट हो गई है।')
    );
  };

  const filteredSortedItems = sortedByTopSold.filter((item) =>
    catFilter === 'all' ? true : item.category === catFilter
  );

  const isLoss = summary.netProfitLossPaise < 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.contentContainer,
        isDesktop && styles.desktopContainer,
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            {isDesktop
              ? t('Owner Desktop Billing & Stock Console', 'ओनर डेस्कटॉप बिलिंग व स्टॉक कंसोल')
              : t('Owner Billing & Stock Machine', 'ओनर बिलिंग व स्टॉक मशीन')}
          </Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {t(
              'Instant billing, negotiable rate, UPI/Cash, warranty & live stock.',
              'तुरंत बिलिंग, मोलभाव रेट, UPI/कैश, वारंटी और लाइव स्टॉक।'
            )}
          </Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={[
              styles.shopBadgeBtn,
              { borderColor: isShopOpen ? '#2563EB' : '#DC2626' },
            ]}
            onPress={toggleShopOpen}
          >
            <View
              style={[
                styles.dot,
                { backgroundColor: isShopOpen ? '#2563EB' : '#DC2626' },
              ]}
            />
            <Text
              style={{
                color: isShopOpen ? '#2563EB' : '#DC2626',
                fontSize: 12,
                fontWeight: '800',
              }}
            >
              {isShopOpen ? t('OPEN', 'खुला') : t('CLOSED', 'बंद')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.backPill, { borderColor: colors.border }]}
            onPress={() => setRoute('customer')}
          >
            <Text style={[styles.backPillText, { color: colors.text }]}>
              {t('Customer View', 'कस्टमर व्यू')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Period Selector */}
      <View style={styles.periodRow}>
        {(
          [
            { id: 'today', en: 'Today', hi: 'आज' },
            { id: 'weekly', en: 'Weekly', hi: 'साप्ताहिक' },
            { id: 'monthly', en: 'Monthly', hi: 'मासिक' },
            { id: 'yearly', en: 'Yearly', hi: 'वार्षिक' },
            { id: 'all', en: 'All', hi: 'कुल' },
          ] as { id: SummaryPeriod; en: string; hi: string }[]
        ).map((p) => {
          const active = period === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.periodChip,
                { borderColor: colors.border },
                active && styles.periodActive,
              ]}
              onPress={() => setPeriod(p.id)}
            >
              <Text
                style={[
                  styles.periodLabel,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
              >
                {t(p.en, p.hi)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Live Summary Cards */}
      <View style={styles.summaryRow}>
        <View style={[styles.statCard, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('Sales', 'कुल बिक्री')} ({summary.billCount} {t('bills', 'बिल')})
          </Text>
          <Text style={styles.statBlue}>{formatINR(summary.totalSalesPaise)}</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('Stock Purchased', 'खरीदा गया माल')}
          </Text>
          <Text style={[styles.statVal, { color: colors.text }]}>
            {formatINR(summary.totalPurchasePaise)}
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <View style={styles.plHeader}>
            {isLoss ? (
              <TrendingDown size={14} color="#DC2626" />
            ) : (
              <TrendingUp size={14} color="#2563EB" />
            )}
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              {isLoss ? t('Loss', 'नुकसान') : t('Profit', 'मुनाफा')}
            </Text>
          </View>
          <Text
            style={[
              styles.statVal,
              { color: isLoss ? '#DC2626' : '#2563EB' },
            ]}
          >
            {formatINR(Math.abs(summary.netProfitLossPaise))}
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('Units Sold', 'बिके हुए नग')}
          </Text>
          <Text style={[styles.statVal, { color: colors.text }]}>
            {summary.totalSoldUnits}
          </Text>
        </View>
      </View>

      {/* Main Content Columns */}
      <View style={[styles.mainGrid, isDesktop && styles.desktopGrid]}>
        <View style={styles.col}>
          {/* 1. Instant Billing Form */}
          <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
            <View style={styles.cardTitleRow}>
              <Receipt size={18} color="#2563EB" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('Instant Billing Form', 'तुरंत बिलिंग फ़ॉर्म')}
              </Text>
            </View>

            {/* Select Product from Inventory */}
            <Text style={[styles.fieldLabel, { color: colors.text }]}>
              {t('Select Product from Inventory', 'इन्वेंट्री से सामान चुनें')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.prodPicker}
            >
              {items.map((item) => {
                const isSel = item.id === selectedProdId;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.prodPill,
                      { borderColor: colors.border },
                      isSel && styles.prodPillActive,
                    ]}
                    onPress={() => setSelectedProdId(item.id)}
                  >
                    <Text
                      style={[
                        styles.prodPillText,
                        { color: isSel ? '#FFFFFF' : colors.text },
                      ]}
                    >
                      {item.name} ({item.currentStock})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Selected Product Preview Card (Photo + Brand + Name + Category + Stock) */}
            {activeProd && (
              <View style={[styles.selectedPreview, { borderColor: colors.border }]}>
                {activeProd.imageUri ? (
                  <Image
                    source={{ uri: activeProd.imageUri }}
                    style={styles.previewImg}
                    resizeMode="cover"
                  />
                ) : null}
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.brandTag}>{activeProd.brand}</Text>
                  <Text style={[styles.previewName, { color: colors.text }]}>
                    {activeProd.name}
                  </Text>
                  <Text style={[styles.hintLine, { color: colors.textMuted }]}>
                    {t('Category:', 'कैटेगरी:')} {activeProd.category.toUpperCase()} • {t('Stock:', 'स्टॉक:')} {activeProd.currentStock} {activeProd.unit}
                  </Text>
                  <Text style={[styles.hintLine, { color: colors.textMuted }]}>
                    {t('Default Rate:', 'तय रेट:')} ₹{activeProd.sellPricePaise / 100} • {t('Quality:', 'क्वालिटी:')} {activeProd.quality}
                  </Text>
                </View>
              </View>
            )}

            {/* Bill Date (Default Today, Editable to any date) */}
            <View style={styles.twoCol}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  {t('Bill Date (Default Today)', 'बिल तारीख (आज डिफ़ॉल्ट)')}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={billDate}
                  onChangeText={setBillDate}
                />
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  {t('Payment Mode', 'भुगतान माध्यम')}
                </Text>
                <View style={styles.payRow}>
                  {(['UPI', 'Cash'] as PaymentMode[]).map((mode) => {
                    const active = paymentMode === mode;
                    return (
                      <TouchableOpacity
                        key={mode}
                        style={[
                          styles.payBtn,
                          { borderColor: colors.border },
                          active && styles.periodActive,
                        ]}
                        onPress={() => setPaymentMode(mode)}
                      >
                        <Text
                          style={{
                            color: active ? '#FFFFFF' : colors.text,
                            fontSize: 12.5,
                            fontWeight: '800',
                          }}
                        >
                          {mode === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Customer Name & Phone */}
            <View style={styles.twoCol}>
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Customer Name', 'ग्राहक का नाम')}
                placeholderTextColor={colors.textMuted}
                value={custName}
                onChangeText={setCustName}
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Phone', 'मोबाइल')}
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                value={custPhone}
                onChangeText={setCustPhone}
              />
            </View>

            {/* Editable Negotiable Price + Qty + Warranty Months */}
            <View style={styles.threeCol}>
              <View style={{ flex: 0.8, gap: 4 }}>
                <Text style={[styles.miniLabel, { color: colors.textMuted }]}>
                  {t('Qty', 'मात्रा')}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="1"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={billQty}
                  onChangeText={setBillQty}
                />
              </View>

              <View style={{ flex: 1.2, gap: 4 }}>
                <Text style={[styles.miniLabel, { color: colors.textMuted }]}>
                  {t('Final Rate ₹ (Editable)', 'फाइनल रेट ₹ (बदलें)')}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: colors.background, borderColor: '#2563EB', color: colors.text },
                  ]}
                  placeholder="₹"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={billRate}
                  onChangeText={setBillRate}
                />
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.miniLabel, { color: colors.textMuted }]}>
                  {t('Warranty (Mo)', 'वारंटी (महीने)')}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={billWarrantyMonths}
                  onChangeText={setBillWarrantyMonths}
                />
              </View>
            </View>

            {/* Confirm Sale Button */}
            <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirmSale}>
              <Text style={styles.primaryBtnText}>
                {t('Confirm Sale & Update Inventory', 'बिक्री कन्फर्म करें व स्टॉक घटाएं')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 2. Add / List New Product */}
          <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
            <View style={styles.cardTitleRow}>
              <Plus size={18} color="#2563EB" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('List New Product', 'नया सामान लिस्ट करें')}
              </Text>
            </View>

            <View style={styles.twoCol}>
              <TextInput
                style={[
                  styles.input,
                  { flex: 1.3, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Product Name', 'प्रोडक्ट का नाम')}
                placeholderTextColor={colors.textMuted}
                value={newName}
                onChangeText={setNewName}
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Brand Name', 'ब्रांड नाम')}
                placeholderTextColor={colors.textMuted}
                value={newBrand}
                onChangeText={setNewBrand}
              />
            </View>

            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
              ]}
              placeholder={t('Quality / Grade (e.g. ISI Copper)', 'क्वालिटी / ग्रेड')}
              placeholderTextColor={colors.textMuted}
              value={newQuality}
              onChangeText={setNewQuality}
            />

            <View style={styles.catRow}>
              {(
                [
                  { id: 'wiring', en: 'Wiring', hi: 'वायरिंग' },
                  { id: 'lighting', en: 'Lighting', hi: 'लाइटिंग' },
                  { id: 'appliances', en: 'Appliances', hi: 'उपकरण' },
                  { id: 'other', en: 'Other', hi: 'अन्य' },
                ] as const
              ).map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.miniChip,
                    { borderColor: colors.border },
                    newCat === c.id && styles.periodActive,
                  ]}
                  onPress={() => setNewCat(c.id)}
                >
                  <Text style={{ color: newCat === c.id ? '#FFFFFF' : colors.text, fontSize: 11.5, fontWeight: '700' }}>
                    {t(c.en, c.hi)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.twoCol}>
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Purchase Rate ₹', 'खरीद रेट ₹')}
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={newCost}
                onChangeText={setNewCost}
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Selling Rate ₹', 'बिक्री रेट ₹')}
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={newSell}
                onChangeText={setNewSell}
              />
            </View>

            <View style={styles.threeCol}>
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Opening Stock', 'शुरुआती स्टॉक')}
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={newOpening}
                onChangeText={setNewOpening}
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Unit', 'यूनिट')}
                placeholderTextColor={colors.textMuted}
                value={newUnit}
                onChangeText={setNewUnit}
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={t('Warranty Mo', 'वारंटी (महीने)')}
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={newWarranty}
                onChangeText={setNewWarranty}
              />
            </View>

            <TouchableOpacity style={styles.blackBtn} onPress={handleAddItem}>
              <Text style={styles.primaryBtnText}>
                {t('Save Product to Inventory', 'प्रोडक्ट इन्वेंट्री में जोड़ें')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.col}>
          {/* 3. Auto-Sorted Stock by Highest Sold */}
          <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
            <View style={styles.cardTitleRow}>
              <Award size={18} color="#2563EB" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('Stock (Auto-Sorted by Most Sold)', 'स्टॉक (सबसे ज़्यादा बिके सामान ऊपर)')}
              </Text>
            </View>

            <View style={styles.catRow}>
              {(
                [
                  { id: 'all', en: 'All', hi: 'सभी' },
                  { id: 'wiring', en: 'Wiring', hi: 'वायरिंग' },
                  { id: 'lighting', en: 'Lighting', hi: 'लाइटिंग' },
                  { id: 'appliances', en: 'Appliances', hi: 'उपकरण' },
                  { id: 'other', en: 'Other', hi: 'अन्य' },
                ] as const
              ).map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.miniChip,
                    { borderColor: colors.border },
                    catFilter === c.id && styles.periodActive,
                  ]}
                  onPress={() => setCatFilter(c.id)}
                >
                  <Text style={{ color: catFilter === c.id ? '#FFFFFF' : colors.text, fontSize: 11.5, fontWeight: '700' }}>
                    {t(c.en, c.hi)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.stockList}>
              {filteredSortedItems.map((item, idx) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.stockRow,
                    { borderColor: item.id === selectedProdId ? '#2563EB' : colors.border },
                  ]}
                  onPress={() => setSelectedProdId(item.id)}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.stockName, { color: colors.text }]}>
                      #{idx + 1} {item.name}
                    </Text>
                    <Text style={[styles.stockSub, { color: colors.textMuted }]}>
                      {item.brand} • {item.category} • {item.quality}
                    </Text>
                    <Text style={[styles.stockSub, { color: colors.textMuted }]}>
                      {t('Sold:', 'बिका:')} {item.soldQty} • {t('Left:', 'बचा:')} {item.currentStock} • {t('Brought:', 'आया:')} {item.broughtDateLabel}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.stockPrice}>₹{item.sellPricePaise / 100}</Text>
                    <Text style={[styles.stockSub, { color: colors.textMuted }]}>
                      {item.warrantyMonths > 0 ? `${item.warrantyMonths}m warr` : 'No warr'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 4. Bills & Warranty Expiry Tracker */}
          <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('Bills & Warranty Tracker', 'बिल व वारंटी रिकॉर्ड')}
            </Text>

            <View style={styles.stockList}>
              {bills.map((b) => {
                const expired = isWarrantyExpired(b);
                return (
                  <View
                    key={b.id}
                    style={[
                      styles.billRow,
                      { borderColor: expired ? '#DC2626' : colors.border },
                    ]}
                  >
                    <View style={styles.billTop}>
                      <Text style={[styles.billNo, { color: colors.text }]}>
                        {b.billNo} • {b.customerName} ({b.paymentMode})
                      </Text>
                      <View style={styles.warrBadge}>
                        {expired ? (
                          <>
                            <ShieldAlert size={13} color="#DC2626" />
                            <Text style={{ color: '#DC2626', fontSize: 11, fontWeight: '800' }}>
                              {t('EXPIRED', 'एक्सपायर')}
                            </Text>
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={13} color="#2563EB" />
                            <Text style={{ color: '#2563EB', fontSize: 11, fontWeight: '800' }}>
                              {t('ACTIVE', 'चालू')}
                            </Text>
                          </>
                        )}
                      </View>
                    </View>

                    <Text style={[styles.billItem, { color: colors.text }]}>
                      {b.brand} — {b.productName} × {b.qty} ({formatINR(b.totalPaise)})
                    </Text>
                    <Text style={[styles.stockSub, { color: colors.textMuted }]}>
                      {t('Date:', 'तारीख:')} {b.purchasedDateLabel}
                      {b.warrantyMonths > 0 ? ` • ${t('Expires:', 'समाप्त:')} ${b.warrantyExpiryLabel}` : ''}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: { shadowColor: '#090D16', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.05, shadowRadius: 16 },
  android: { elevation: 2 },
  default: { boxShadow: '0px 8px 20px rgba(9, 13, 22, 0.05)' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 124,
    gap: 18,
  },
  desktopContainer: {
    maxWidth: 1240,
    width: '100%',
    alignSelf: 'center',
    paddingTop: 32,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  title: { fontSize: 21, fontWeight: '800' },
  sub: { fontSize: 12.5, marginTop: 2 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shopBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  backPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  backPillText: { fontSize: 12, fontWeight: '700' },
  periodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  periodChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  periodActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  periodLabel: { fontSize: 12, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    flexGrow: 1,
    minWidth: 160,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
    ...cardShadow,
  },
  plHeader: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statLabel: { fontSize: 11.5, fontWeight: '700' },
  statVal: { fontSize: 18, fontWeight: '800' },
  statBlue: { fontSize: 18, fontWeight: '800', color: '#2563EB' },
  mainGrid: { gap: 18 },
  desktopGrid: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flex: 1, gap: 18 },
  card: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
    ...cardShadow,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  fieldLabel: { fontSize: 12.5, fontWeight: '700' },
  miniLabel: { fontSize: 11, fontWeight: '700' },
  prodPicker: { gap: 8 },
  prodPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  prodPillActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  prodPillText: { fontSize: 12, fontWeight: '700' },
  selectedPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  previewImg: {
    width: 68,
    height: 68,
    borderRadius: 12,
  },
  brandTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
  },
  previewName: {
    fontSize: 14,
    fontWeight: '800',
  },
  hintLine: { fontSize: 11.5, fontWeight: '600' },
  payRow: { flexDirection: 'row', gap: 8 },
  payBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  threeCol: { flexDirection: 'row', gap: 8 },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  blackBtn: {
    backgroundColor: '#090D16',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  stockList: { gap: 10 },
  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  stockName: { fontSize: 13.5, fontWeight: '700' },
  stockSub: { fontSize: 11.5, fontWeight: '600' },
  stockPrice: { fontSize: 14.5, fontWeight: '800', color: '#2563EB' },
  billRow: {
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
  },
  billTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billNo: { fontSize: 13, fontWeight: '800' },
  warrBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  billItem: { fontSize: 13.5, fontWeight: '700' },
});