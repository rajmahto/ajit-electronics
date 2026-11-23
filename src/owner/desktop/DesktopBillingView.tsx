import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import {
  FileText,
  MessageCircle,
  Receipt,
  Search,
  CheckCircle2,
  X,
  History,
  FolderPlus,
  Building2,
  Trash2,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import {
  useInventory,
  PaymentMode,
  BillingRecord,
} from '../../context/InventoryContext';
import { BUSINESS_CONFIG } from '../../config/business.config';
import {
  openReceiptPdfOrPrint,
  sendReceiptToCustomerWhatsApp,
} from '../../utils/receiptShare';
import {
  getAutoProductPhoto,
  ProductCategoryKey,
} from '../../utils/catalogImages';
import {
  SaasPalette,
  SaasCard,
  SaasPill,
  SaasButton,
  SaasField,
} from '../../components/SaasPrimitives';

const DEFAULT_CORE_CATS = ['Wiring', 'Lighting', 'Appliances', 'Other'];

const mapCatToKey = (label: string): ProductCategoryKey => {
  const lower = label.trim().toLowerCase();
  if (lower.includes('wir')) return 'wiring';
  if (lower.includes('ligh')) return 'lighting';
  if (lower.includes('appl')) return 'appliances';
  return 'other';
};

const getTodayIso = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getExpiryPreview = (dateStr: string, months: number): string => {
  if (!months || months <= 0) return 'No Warranty';
  const ms = Date.parse(dateStr);
  const dt = new Date(Number.isNaN(ms) ? Date.now() : ms);
  dt.setMonth(dt.getMonth() + months);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const DesktopBillingView: React.FC<{ palette: SaasPalette }> = ({
  palette,
}) => {
  const { t } = useLanguage();
  const {
    items,
    bills,
    categories,
    addCategory,
    removeCategory,
    recordSaleAndBill,
    isWarrantyExpired,
  } = useInventory();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [selectedCompany, setSelectedCompany] = useState<string>('All');
  const [newCatInput, setNewCatInput] = useState<string>('');
  const [showCatManager, setShowCatManager] = useState<boolean>(false);

  const companyList = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      if (it.brand && it.brand.trim()) set.add(it.brand.trim());
    });
    return ['All', ...Array.from(set)];
  }, [items]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((it) => {
      if (selectedCompany !== 'All' && it.brand !== selectedCompany) {
        return false;
      }
      if (selectedCat !== 'All') {
        const itemCatLabel = (it.customCategory || it.category || '').toLowerCase();
        const targetLabel = selectedCat.toLowerCase();
        if (
          itemCatLabel !== targetLabel &&
          it.category !== mapCatToKey(selectedCat)
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.brand.toLowerCase().includes(q) ||
        it.quality.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, selectedCat, selectedCompany]);

  const [selectedId, setSelectedId] = useState<string>(items[0]?.id || 'p1');

  useEffect(() => {
    if (
      filteredCatalog.length > 0 &&
      !filteredCatalog.some((it) => it.id === selectedId)
    ) {
      setSelectedId(filteredCatalog[0].id);
    }
  }, [filteredCatalog, selectedId]);

  const activeItem =
    items.find((i) => i.id === selectedId) || filteredCatalog[0] || items[0];

  const [billDate, setBillDate] = useState<string>(getTodayIso());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [custName, setCustName] = useState<string>('');
  const [custPhone, setCustPhone] = useState<string>('');
  const [qtyText, setQtyText] = useState<string>('1');
  const [rateText, setRateText] = useState<string>(
    activeItem ? String(activeItem.sellPricePaise / 100) : ''
  );
  const [paidText, setPaidText] = useState<string>(
    activeItem ? String(activeItem.sellPricePaise / 100) : ''
  );
  const [warrantyText, setWarrantyText] = useState<string>(
    activeItem ? String(activeItem.warrantyMonths) : '0'
  );
  const [currentBill, setCurrentBill] = useState<BillingRecord | null>(
    bills[0] || null
  );

  useEffect(() => {
    if (activeItem) {
      const rStr = String(activeItem.sellPricePaise / 100);
      setRateText(rStr);
      setPaidText(rStr);
      setWarrantyText(String(activeItem.warrantyMonths));
    }
  }, [activeItem]);

  const handleCreateCategory = () => {
    const clean = newCatInput.trim();
    if (!clean) return;
    const ok = addCategory(clean);
    if (ok) {
      setSelectedCat(clean);
      setNewCatInput('');
    }
  };

  const formatINR = (paise: number) =>
    `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const qtyNum = Math.max(1, Number(qtyText) || 1);
  const rateNum = Math.max(0, Number(rateText) || 0);
  const warMonthsNum = Math.max(0, Number(warrantyText) || 0);
  const liveTotalRupees = qtyNum * rateNum;
  const liveTotalPaise = Math.round(liveTotalRupees * 100);
  const paidRupees =
    paidText.trim() === '' ? liveTotalRupees : Math.max(0, Number(paidText) || 0);
  const dueRupees = Math.max(
    0,
    Math.round((liveTotalRupees - paidRupees) * 100) / 100
  );
  const liveExpLabel = getExpiryPreview(billDate, warMonthsNum);
  const baseRateRupees = activeItem ? activeItem.sellPricePaise / 100 : 0;
  const rateDiffRupees = Math.round((rateNum - baseRateRupees) * 100) / 100;

  const handleConfirmSale = () => {
    if (!activeItem) return;
    const res = recordSaleAndBill({
      productId: activeItem.id,
      qty: Number(qtyText),
      sellRateRupees: Number(rateText),
      paymentMode,
      billDateInput: billDate,
      customerName: custName,
      customerPhone: custPhone,
      warrantyMonths: Number.isFinite(warMonthsNum) ? warMonthsNum : 0,
    });

    if (!res.ok) {
      Alert.alert(t('Billing Error', 'बिलिंग त्रुटि'), res.message || '');
      return;
    }

    if (res.bill) {
      setCurrentBill(res.bill);
    }

    setCustName('');
    setCustPhone('');
    setQtyText('1');

    Alert.alert(
      t('Sale Confirmed & Receipt Ready', 'बिक्री कन्फर्म व रसीद तैयार'),
      `${res.bill?.billNo} • ${res.bill?.customerName}\n${formatINR(res.bill?.totalPaise || 0)}`
    );
  };

  const activeReceipt = currentBill || bills[0] || null;
  const lastBill = useMemo(() => {
    if (!activeReceipt) return bills[1] || null;
    const found = bills.find((b) => b.id !== activeReceipt.id);
    return found || null;
  }, [bills, activeReceipt]);

  const receiptExpired = activeReceipt ? isWarrantyExpired(activeReceipt) : false;
  const receiptStatusLabel = receiptExpired
    ? t('Warranty Completed', 'वारंटी समाप्त')
    : t('Warranty Active', 'वारंटी चालू');

  return (
    <View style={styles.wideLayout}>
      {/* Product Catalog + Category Manager + Company Sync */}
      <SaasCard palette={palette}>
        <View style={styles.catalogTopBar}>
          <View style={styles.headerLine}>
            <Search size={17} color={palette.blue} />
            <Text style={[styles.panelTitle, { color: palette.text }]}>
              {t('Select Product & Photo', 'सामान व फ़ोटो चुनें')} ({filteredCatalog.length})
            </Text>
          </View>

          <SaasButton
            title={
              showCatManager
                ? t('Hide Category Manager', 'कैटेगरी बॉक्स बंद करें')
                : t('Manage Categories', 'कैटेगरी बनाएं व मैनेज करें')
            }
            variant={showCatManager ? 'primary' : 'secondary'}
            icon={
              <FolderPlus
                size={15}
                color={showCatManager ? '#FFFFFF' : palette.text}
              />
            }
            onPress={() => setShowCatManager((prev) => !prev)}
            palette={palette}
            style={{ height: 38, paddingVertical: 0, paddingHorizontal: 14 }}
          />
        </View>

        {showCatManager && (
          <View
            style={[
              styles.catManagerBox,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <View style={styles.formRow}>
              <SaasField
                placeholder={t(
                  'New Category Name (e.g. Cables, MCB)',
                  'नई कैटेगरी का नाम'
                )}
                value={newCatInput}
                onChangeText={setNewCatInput}
                palette={palette}
                containerStyle={{ flex: 1, minWidth: 200 }}
                style={{ height: 40 }}
              />
              <SaasButton
                title={t('Add Category', 'कैटेगरी जोड़ें')}
                onPress={handleCreateCategory}
                palette={palette}
                style={{ height: 40, paddingVertical: 0 }}
              />
            </View>

            <View style={styles.wrapRow}>
              {categories.map((catName) => {
                const isDefault = DEFAULT_CORE_CATS.includes(catName);
                return (
                  <View
                    key={catName}
                    style={[
                      styles.catTagPill,
                      { backgroundColor: palette.card, borderColor: palette.border },
                    ]}
                  >
                    <Text
                      style={{
                        color: palette.text,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {catName}
                    </Text>
                    {!isDefault && (
                      <TouchableOpacity onPress={() => removeCategory(catName)}>
                        <Trash2 size={13} color={palette.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Synced Categories Bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pickerCardsRow}
        >
          {['All', ...categories].map((catName) => {
            const active = selectedCat === catName;
            return (
              <TouchableOpacity
                key={catName}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? palette.blue : palette.cardSub,
                    borderColor: active ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => setSelectedCat(catName)}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : palette.text,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {catName === 'All'
                    ? t('All Categories', 'सभी कैटेगरी')
                    : catName}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Company / Brand Sync Strip */}
        <View style={styles.companySyncWrap}>
          <View style={styles.headerLine}>
            <Building2 size={15} color={palette.blue} />
            <Text style={[styles.miniLabel, { color: palette.muted }]}>
              {t('Company Sync:', 'कंपनी सिंक:')}
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pickerCardsRow}
          >
            {companyList.map((comp) => {
              const active = selectedCompany === comp;
              return (
                <TouchableOpacity
                  key={comp}
                  style={[
                    styles.companyChip,
                    {
                      backgroundColor: active ? palette.blue : palette.cardSub,
                      borderColor: active ? palette.blue : palette.border,
                    },
                  ]}
                  onPress={() => setSelectedCompany(comp)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.text,
                      fontSize: 11.5,
                      fontWeight: '800',
                    }}
                  >
                    {comp === 'All' ? t('All Companies', 'सभी कंपनी') : comp}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Search Input */}
        <View
          style={[
            styles.searchBarWrap,
            { backgroundColor: palette.cardSub, borderColor: palette.border },
          ]}
        >
          <Search size={15} color={palette.muted} />
          <SaasField
            placeholder={t(
              'Search product, company, quality or category...',
              'प्रोडक्ट, कंपनी, क्वालिटी या कैटेगरी खोजें...'
            )}
            value={searchQuery}
            onChangeText={setSearchQuery}
            palette={palette}
            containerStyle={{ flex: 1 }}
            style={{ height: 38, borderWidth: 0, backgroundColor: 'transparent' }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={15} color={palette.muted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Product Cards */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pickerCardsRow}
        >
          {filteredCatalog.map((it) => {
            const isSelected = it.id === activeItem?.id;
            const isOut = it.currentStock === 0;
            const isLow = it.currentStock > 0 && it.currentStock <= 5;
            const stColor = isOut
              ? palette.error
              : isLow
              ? palette.warning
              : palette.success;
            const hasWarranty = it.warrantyMonths > 0;
            const photoSrc =
              it.imageUri || getAutoProductPhoto(it.name, it.category);

            return (
              <TouchableOpacity
                key={it.id}
                style={[
                  styles.pickerCard,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: isSelected ? palette.blue : palette.border,
                  },
                ]}
                onPress={() => setSelectedId(it.id)}
              >
                <View style={styles.pickerTop}>
                  <Image
                    source={{ uri: photoSrc }}
                    style={styles.pickerThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.pickerBadgeRow}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: palette.blue,
                          fontSize: 11,
                          fontWeight: '800',
                          flex: 1,
                        }}
                      >
                        {it.brand}
                      </Text>
                      {isSelected && (
                        <CheckCircle2 size={14} color={palette.blue} />
                      )}
                    </View>

                    <Text
                      numberOfLines={1}
                      style={[styles.pickerName, { color: palette.text }]}
                    >
                      {it.name}
                    </Text>

                    <Text
                      style={{
                        color: palette.text,
                        fontSize: 13.5,
                        fontWeight: '800',
                      }}
                    >
                      ₹{it.sellPricePaise / 100}
                    </Text>

                    <View style={styles.pickerMetaLine}>
                      <Text
                        style={{
                          color: stColor,
                          fontSize: 11,
                          fontWeight: '800',
                        }}
                      >
                        {t('Stock:', 'स्टॉक:')} {it.currentStock} {it.unit}
                      </Text>
                      <Text
                        style={{
                          color: hasWarranty ? palette.success : palette.warning,
                          fontSize: 10.5,
                          fontWeight: '800',
                        }}
                      >
                        {hasWarranty
                          ? `${it.warrantyMonths}M ${t('War', 'वारंटी')}`
                          : t('No War', 'नो वारंटी')}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </SaasCard>

      {/* Two-Column Workspace */}
      <View style={styles.splitRow}>
        <SaasCard palette={palette} style={styles.billFormPanel}>
          <View style={styles.headerLine}>
            <Receipt size={19} color={palette.blue} />
            <Text style={[styles.bigPanelTitle, { color: palette.text }]}>
              {t('Create Customer Bill', 'ग्राहक का बिल बनाएं')}
            </Text>
          </View>

          {activeItem && (
            <View
              style={[
                styles.productBanner,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
            >
              <Image
                source={{
                  uri:
                    activeItem.imageUri ||
                    getAutoProductPhoto(activeItem.name, activeItem.category),
                }}
                style={styles.productPhoto}
                resizeMode="cover"
              />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.pickerBadgeRow}>
                  <Text
                    style={{
                      color: palette.blue,
                      fontSize: 11.5,
                      fontWeight: '800',
                    }}
                  >
                    {activeItem.brand} •{' '}
                    {(
                      activeItem.customCategory || activeItem.category
                    ).toUpperCase()}
                  </Text>
                  <SaasPill
                    label={
                      activeItem.warrantyMonths > 0
                        ? `${activeItem.warrantyMonths}M ${t('Warranty', 'वारंटी')}`
                        : t('No Warranty', 'नो वारंटी')
                    }
                    tone={activeItem.warrantyMonths > 0 ? 'green' : 'neutral'}
                    palette={palette}
                  />
                </View>

                <Text style={[styles.bigItemName, { color: palette.text }]}>
                  {activeItem.name}
                </Text>

                <Text style={[styles.meta, { color: palette.muted }]}>
                  {t('Quality:', 'क्वालिटी:')} {activeItem.quality} •{' '}
                  {t('Stock Left:', 'बचा स्टॉक:')} {activeItem.currentStock}{' '}
                  {activeItem.unit}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.spaciousFormGrid}>
            <SaasField
              label={t('Bill Date (Default Today)', 'बिल तारीख (आज डिफ़ॉल्ट)')}
              placeholder="YYYY-MM-DD"
              value={billDate}
              onChangeText={setBillDate}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 180 }}
            />

            <View style={{ gap: 6 }}>
              <Text style={[styles.bigFieldLabel, { color: palette.muted }]}>
                {t('Payment Mode', 'भुगतान माध्यम')}
              </Text>
              <View style={styles.formRow}>
                {(['UPI', 'Cash'] as PaymentMode[]).map((m) => {
                  const active = paymentMode === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.bigModeBtn,
                        {
                          backgroundColor: active ? palette.blue : palette.cardSub,
                          borderColor: active ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => setPaymentMode(m)}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : palette.text,
                          fontSize: 13,
                          fontWeight: '800',
                        }}
                      >
                        {m === 'Cash' ? t('Cash', 'कैश') : 'UPI'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.spaciousFormGrid}>
            <SaasField
              label={t('Customer Name', 'ग्राहक का नाम')}
              placeholder={t('Enter customer name', 'ग्राहक का नाम लिखें')}
              value={custName}
              onChangeText={setCustName}
              palette={palette}
              containerStyle={{ flex: 1.2, minWidth: 190 }}
            />

            <SaasField
              label={t('Customer WhatsApp Number', 'ग्राहक व्हाट्सएप नंबर')}
              placeholder={t('e.g. 9876543210', 'जैसे 9876543210')}
              value={custPhone}
              onChangeText={setCustPhone}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 170 }}
            />
          </View>

          <View style={styles.spaciousFormGrid}>
            <SaasField
              label={t('Quantity', 'मात्रा')}
              placeholder="1"
              keyboardType="numeric"
              value={qtyText}
              onChangeText={setQtyText}
              palette={palette}
              containerStyle={{ width: 95 }}
            />

            <SaasField
              label={t('Rate ₹', 'रेट ₹')}
              placeholder="₹"
              keyboardType="numeric"
              value={rateText}
              onChangeText={setRateText}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 130 }}
            />

            <SaasField
              label={t('Paid ₹', 'जमा ₹')}
              placeholder="₹"
              keyboardType="numeric"
              value={paidText}
              onChangeText={setPaidText}
              palette={palette}
              containerStyle={{ flex: 1, minWidth: 120 }}
            />

            <SaasField
              label={t('Warranty (Mo)', 'वारंटी (महीने)')}
              placeholder="0"
              keyboardType="numeric"
              value={warrantyText}
              onChangeText={setWarrantyText}
              palette={palette}
              containerStyle={{ width: 120 }}
            />
          </View>

          <View
            style={[
              styles.bigCalcStrip,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.meta, { color: palette.muted }]}>
              {rateDiffRupees !== 0
                ? `${t('Rate Diff:', 'रेट अंतर:')} ${rateDiffRupees > 0 ? '+' : ''}₹${rateDiffRupees}`
                : t('Standard Rate', 'तय रेट')}{' '}
              • {t('Due:', 'बकाया:')}{' '}
              <Text
                style={{
                  color: dueRupees > 0 ? palette.error : palette.success,
                  fontWeight: '800',
                }}
              >
                ₹{dueRupees}
              </Text>{' '}
              • {t('Expiry:', 'समाप्ति:')} {liveExpLabel}
            </Text>
            <Text
              style={{ color: palette.blue, fontSize: 17, fontWeight: '800' }}
            >
              {t('Total:', 'कुल:')} {formatINR(liveTotalPaise)}
            </Text>
          </View>

          <SaasButton
            title={t(
              'Confirm Bill & Update Stock + Earnings',
              'बिल कन्फर्म करें व स्टॉक + कमाई अपडेट करें'
            )}
            onPress={handleConfirmSale}
            palette={palette}
          />
        </SaasCard>

        {/* Right Column: Receipt & Last Bill */}
        <SaasCard palette={palette} style={styles.receiptPanel}>
          <View style={styles.receiptTop}>
            <View>
              <Text
                style={{ color: palette.blue, fontSize: 11, fontWeight: '800' }}
              >
                {t('CURRENT BILL RECEIPT', 'वर्तमान बिल रसीद')}
              </Text>
              <Text style={[styles.panelTitle, { color: palette.text }]}>
                {activeReceipt ? activeReceipt.billNo : BUSINESS_CONFIG.name}
              </Text>
            </View>

            {activeReceipt && activeReceipt.warrantyMonths > 0 && (
              <SaasPill
                label={receiptStatusLabel}
                tone={receiptExpired ? 'red' : 'green'}
                palette={palette}
              />
            )}
          </View>

          <View
            style={[
              styles.receiptPaper,
              { backgroundColor: palette.cardSub, borderColor: palette.border },
            ]}
          >
            {activeReceipt ? (
              <>
                <Text style={[styles.meta, { color: palette.muted }]}>
                  {BUSINESS_CONFIG.name} • {BUSINESS_CONFIG.primaryPhone} •{' '}
                  {activeReceipt.purchasedDateLabel}
                </Text>
                <Text style={[styles.itemName, { color: palette.text }]}>
                  {t('Customer:', 'ग्राहक:')} {activeReceipt.customerName}
                  {activeReceipt.customerPhone
                    ? ` (${activeReceipt.customerPhone})`
                    : ''}
                </Text>

                <View
                  style={[styles.dividerRow, { borderColor: palette.border }]}
                >
                  <Image
                    source={{
                      uri:
                        activeReceipt.imageUri ||
                        getAutoProductPhoto(
                          activeReceipt.productName,
                          activeReceipt.category
                        ),
                    }}
                    style={styles.receiptThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.itemName, { color: palette.text }]}>
                      {activeReceipt.productName}
                    </Text>
                    <Text style={[styles.meta, { color: palette.muted }]}>
                      {activeReceipt.brand} • {activeReceipt.quality} •{' '}
                      {activeReceipt.paymentMode}
                    </Text>
                    <Text
                      style={{
                        color: palette.blue,
                        fontSize: 14,
                        fontWeight: '800',
                      }}
                    >
                      {activeReceipt.qty} ×{' '}
                      {formatINR(activeReceipt.sellRatePaise)} ={' '}
                      {formatINR(activeReceipt.totalPaise)}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.meta, { color: palette.muted }]}>
                  {activeReceipt.warrantyMonths > 0
                    ? `${t('Warranty:', 'वारंटी:')} ${activeReceipt.warrantyMonths} ${t('Months', 'महीने')} • ${t('Expires:', 'समाप्त:')} ${activeReceipt.warrantyExpiryLabel}`
                    : t('Warranty: No Warranty', 'वारंटी: लागू नहीं')}
                </Text>
              </>
            ) : null}
          </View>

          {activeReceipt && (
            <View style={styles.formRow}>
              <SaasButton
                title={t('Download PDF', 'PDF डाउनलोड')}
                variant="secondary"
                icon={<FileText size={15} color={palette.text} />}
                onPress={() =>
                  openReceiptPdfOrPrint(activeReceipt, receiptStatusLabel)
                }
                palette={palette}
                style={{ flex: 1, minWidth: 120 }}
              />

              <SaasButton
                title={t('Send to WhatsApp', 'व्हाट्सएप पर भेजें')}
                icon={<MessageCircle size={15} color="#FFFFFF" />}
                onPress={() =>
                  sendReceiptToCustomerWhatsApp(
                    activeReceipt,
                    receiptStatusLabel
                  )
                }
                palette={palette}
                style={{
                  flex: 1.35,
                  minWidth: 145,
                  backgroundColor: palette.success,
                  borderColor: palette.success,
                }}
              />
            </View>
          )}

          <View style={styles.headerLine}>
            <History size={16} color={palette.warning} />
            <Text style={[styles.panelTitle, { color: palette.text }]}>
              {t('Last Bill', 'पिछला बिल')}
            </Text>
          </View>

          {lastBill ? (
            <TouchableOpacity
              style={[
                styles.miniBillRow,
                { backgroundColor: palette.cardSub, borderColor: palette.border },
              ]}
              onPress={() => setCurrentBill(lastBill)}
            >
              <View style={styles.receiptTop}>
                <Text style={[styles.itemName, { color: palette.text }]}>
                  {lastBill.billNo} • {lastBill.customerName} (
                  {lastBill.paymentMode})
                </Text>
                {lastBill.warrantyMonths > 0 && (
                  <SaasPill
                    label={
                      isWarrantyExpired(lastBill)
                        ? t('Warranty Completed', 'वारंटी समाप्त')
                        : t('Warranty Active', 'वारंटी चालू')
                    }
                    tone={isWarrantyExpired(lastBill) ? 'red' : 'green'}
                    palette={palette}
                  />
                )}
              </View>
              <Text style={[styles.meta, { color: palette.muted }]}>
                {lastBill.brand} • {lastBill.productName} × {lastBill.qty} —{' '}
                {formatINR(lastBill.totalPaise)} • {lastBill.purchasedDateLabel}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={[styles.meta, { color: palette.muted }]}>
              {t('No previous bill recorded yet.', 'अभी कोई पिछला बिल दर्ज नहीं है।')}
            </Text>
          )}
        </SaasCard>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wideLayout: { gap: 20 },
  catalogTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  catManagerBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  catTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  companySyncWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  companyChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  catChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, borderWidth: 1 },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  pickerCardsRow: { gap: 12, paddingVertical: 2 },
  pickerCard: { width: 265, padding: 12, borderRadius: 14, borderWidth: 1.5 },
  pickerTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerThumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#0F172A',
  },
  pickerBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  pickerName: { fontSize: 13, fontWeight: '800' },
  pickerMetaLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  splitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    alignItems: 'flex-start',
  },
  billFormPanel: { flex: 1.35, minWidth: 460 },
  receiptPanel: { flex: 1, minWidth: 380 },
  headerLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  panelTitle: { fontSize: 15.5, fontWeight: '800' },
  bigPanelTitle: { fontSize: 18, fontWeight: '800' },
  miniLabel: { fontSize: 11.5, fontWeight: '700' },
  bigFieldLabel: { fontSize: 12, fontWeight: '700' },
  productBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  productPhoto: {
    width: 82,
    height: 82,
    borderRadius: 14,
    backgroundColor: '#0F172A',
  },
  bigItemName: { fontSize: 15.5, fontWeight: '800' },
  itemName: { fontSize: 13.5, fontWeight: '800' },
  meta: { fontSize: 12, fontWeight: '600' },
  formRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
  },
  spaciousFormGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    alignItems: 'flex-end',
  },
  bigModeBtn: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bigCalcStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  receiptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  receiptPaper: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    gap: 10,
  },
  receiptThumb: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: '#0F172A',
  },
  miniBillRow: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
});