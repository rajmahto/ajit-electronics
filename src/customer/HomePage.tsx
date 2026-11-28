import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Wrench, ShoppingBag, ArrowUpRight, KeyRound } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { BUSINESS_CONFIG } from '../config/business.config';

const REQUIRED_SECRET_TAPS = 5;

export const HomePage: React.FC = () => {
  const { t } = useLanguage();
  const {
    colors,
    customerMode,
    setCustomerMode,
    setRepairTab,
    setStoreTab,
    setRoute,
    isOwnerAuthenticated,
  } = useTheme();

  const [secretTap, setSecretTap] = useState(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleSecretTap = () => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    const next = secretTap + 1;
    if (next >= REQUIRED_SECRET_TAPS) {
      setSecretTap(0);
      setRoute(isOwnerAuthenticated ? 'owner' : 'owner_login');
      return;
    }

    setSecretTap(next);
    resetTimerRef.current = setTimeout(() => {
      setSecretTap(0);
    }, 3000);
  };

  const remainingTaps = REQUIRED_SECRET_TAPS - secretTap;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header: Brand + Secret Entry Button + Mode Pill */}
      <View style={styles.topRow}>
        <View style={{ gap: 2 }}>
          <Text style={[styles.brandText, { color: colors.text }]}>
            {BUSINESS_CONFIG.name}
          </Text>
          {secretTap > 0 && (
            <Text style={styles.secretHint}>
              {t(
                `${remainingTaps} more tap${remainingTaps > 1 ? 's' : ''} for Owner`,
                `ओनर लॉगिन के लिए ${remainingTaps} बार और टैप करें`
              )}
            </Text>
          )}
        </View>

        <View style={styles.topRightGroup}>
          <TouchableOpacity
            style={[
              styles.secretBtn,
              {
                backgroundColor: secretTap > 0 ? 'rgba(37, 99, 235, 0.10)' : colors.glassSurface,
                borderColor: secretTap > 0 ? '#2563EB' : colors.glassBorder,
              },
            ]}
            onPress={handleSecretTap}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.75}
            accessibilityLabel={t('Secret owner entry', 'सीक्रेट ओनर एंट्री')}
          >
            <KeyRound
              size={14}
              color={secretTap > 0 ? '#2563EB' : colors.textMuted}
            />
          </TouchableOpacity>

          <View
            style={[
              styles.modePill,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.pillOpt,
                customerMode === 'repair' && styles.pillActive,
              ]}
              onPress={() => setCustomerMode('repair')}
            >
              <Text
                style={[
                  styles.pillLabel,
                  { color: customerMode === 'repair' ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                {t('Repair', 'रिपेयर')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.pillOpt,
                customerMode === 'store' && styles.pillActive,
              ]}
              onPress={() => setCustomerMode('store')}
            >
              <Text
                style={[
                  styles.pillLabel,
                  { color: customerMode === 'store' ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                {t('Store', 'स्टोर')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Clean Intro Card */}
      <View
        style={[
          styles.introCard,
          { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
        ]}
      >
        <Text style={styles.blueTag}>
          {t('WELCOME', 'परिचय')}
        </Text>
        <Text style={[styles.introTitle, { color: colors.text }]}>
          {t(
            'All electronics repair and new parts & items available here.',
            'यहाँ सभी इलेक्ट्रॉनिक्स का रिपेयर और नए पार्ट्स व सामान मिल जाएंगे।'
          )}
        </Text>
        <Text style={[styles.introDesc, { color: colors.textMuted }]}>
          {t(
            'Simple repair requests with shop inspection, and clear store product prices for visiting or enquiry.',
            'दुकान पर जांच के बाद स्पष्ट रिपेयर एस्टीमेट, और स्टोर के सामान व कीमत की पूरी जानकारी।'
          )}
        </Text>
      </View>

      {/* Two Clean Glass Action Cards */}
      <View style={styles.cardsStack}>
        <TouchableOpacity
          style={[
            styles.glassCard,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
          activeOpacity={0.8}
          onPress={() => {
            setCustomerMode('repair');
            setRepairTab('request');
          }}
        >
          <View style={styles.cardTop}>
            <Wrench size={24} color="#2563EB" />
            <ArrowUpRight size={20} color="#2563EB" />
          </View>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('Repair Service', 'रिपेयर सर्विस')}
          </Text>
          <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
            {t(
              'Book repair for electronics & track live status. Final estimate after physical check.',
              'इलेक्ट्रॉनिक्स रिपेयर बुक करें और स्टेटस देखें। जांच के बाद एस्टीमेट तय होगा।'
            )}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.glassCard,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
          activeOpacity={0.8}
          onPress={() => {
            setCustomerMode('store');
            setStoreTab('products');
          }}
        >
          <View style={styles.cardTop}>
            <ShoppingBag size={24} color="#2563EB" />
            <ArrowUpRight size={20} color="#2563EB" />
          </View>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('Store Products & Prices', 'स्टोर प्रोडक्ट्स व कीमत')}
          </Text>
          <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
            {t(
              'Check new parts, wiring, lighting & appliances prices. Visit shop or contact for enquiry.',
              'नए पार्ट्स, वायरिंग, लाइटिंग और उपकरणों की कीमत देखें। जानकारी के लिए संपर्क करें।'
            )}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0px 8px 20px rgba(9, 13, 22, 0.05)',
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 115,
    gap: 20,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    fontSize: 18,
    fontWeight: '800',
  },
  secretHint: {
    color: '#2563EB',
    fontSize: 11,
    fontWeight: '700',
  },
  secretBtn: {
    width: 32,
    height: 32,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modePill: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 18,
    borderWidth: 1,
    ...cardShadow,
  },
  pillOpt: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 15,
  },
  pillActive: {
    backgroundColor: '#2563EB',
  },
  pillLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  introCard: {
    padding: 22,
    borderRadius: 26,
    borderWidth: 1,
    gap: 8,
    ...cardShadow,
  },
  blueTag: {
    color: '#2563EB',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  introTitle: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 25,
  },
  introDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  cardsStack: {
    gap: 18,
  },
  glassCard: {
    padding: 22,
    borderRadius: 26,
    borderWidth: 1,
    gap: 10,
    ...cardShadow,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
});