import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import { Search, MessageCircle, Phone, Tag } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { BUSINESS_CONFIG } from '../config/business.config';
import { STORE_PRODUCTS } from '../config/products.data';

export const ProductsPage: React.FC = () => {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = STORE_PRODUCTS.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const enquiryWhatsApp = (productName: string, priceRupees: number) => {
    const msg = encodeURIComponent(
      `नमस्ते ${BUSINESS_CONFIG.name}, मुझे "${productName}" (₹${priceRupees}) की उपलब्धता और खरीदारी की जानकारी चाहिए।`
    );
    Linking.openURL(`https://wa.me/${BUSINESS_CONFIG.whatsappPhone}?text=${msg}`);
  };

  const openDialer = () => {
    Linking.openURL(`tel:${BUSINESS_CONFIG.primaryPhone}`);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topHeader}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('Store Products', 'दुकान के प्रोडक्ट्स')}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {t('Items & Prices • Visit shop or enquire via WhatsApp/Call', 'सामान और कीमत • दुकान पर आकर खरीदें या पूछताछ करें')}
        </Text>
      </View>

      {/* Search Bar */}
      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Search size={18} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder={t('Search products (e.g. Wire, LED, Fan, MCB)...', 'सामान खोजें (उदा. Wire, LED, Fan, MCB)...')}
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Products List */}
      <View style={styles.list}>
        {filtered.map((item) => {
          const priceRupees = item.pricePaise / 100;
          return (
            <View
              key={item.id}
              style={[
                styles.itemCard,
                { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
              ]}
            >
              <View style={styles.itemHeader}>
                <View style={styles.nameBlock}>
                  <Text style={[styles.itemName, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  <View style={styles.tagRow}>
                    <Tag size={12} color={colors.textMuted} />
                    <Text style={[styles.tagText, { color: colors.textMuted }]}>
                      {item.warranty} • {item.unit}
                    </Text>
                  </View>
                </View>

                <View style={styles.priceBlock}>
                  <Text style={styles.priceText}>₹{priceRupees.toLocaleString('en-IN')}</Text>
                  <Text style={[styles.unitText, { color: colors.textMuted }]}>/{item.unit}</Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.waBtn}
                  onPress={() => enquiryWhatsApp(item.name, priceRupees)}
                  activeOpacity={0.8}
                >
                  <MessageCircle size={15} color="#FFFFFF" />
                  <Text style={styles.btnLabel}>WhatsApp</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.callBtn, { borderColor: colors.border }]}
                  onPress={openDialer}
                  activeOpacity={0.8}
                >
                  <Phone size={15} color={colors.text} />
                  <Text style={[styles.callLabel, { color: colors.text }]}>
                    {t('Call', 'कॉल')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: { shadowColor: '#090D16', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.05, shadowRadius: 14 },
  android: { elevation: 2 },
  default: { boxShadow: '0px 6px 16px rgba(9, 13, 22, 0.05)' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 115,
    gap: 16,
  },
  topHeader: { gap: 4 },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 12.5, lineHeight: 18 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    ...cardShadow,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600' },
  list: { gap: 14 },
  itemCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
    ...cardShadow,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  nameBlock: { flex: 1, gap: 4 },
  itemName: { fontSize: 15, fontWeight: '700' },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tagText: { fontSize: 11.5, fontWeight: '500' },
  priceBlock: { alignItems: 'flex-end' },
  priceText: { fontSize: 17, fontWeight: '800', color: '#2563EB' },
  unitText: { fontSize: 10.5, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10 },
  waBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 9,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  btnLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  callBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  callLabel: { fontSize: 12, fontWeight: '700' },
});