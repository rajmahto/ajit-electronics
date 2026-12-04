import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  Check,
  Globe,
  Lock,
  Moon,
  Palette,
  ShieldCheck,
  Store,
} from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme, type AppThemeMode } from '../../../context/ThemeContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import { type MobileThemeTokens } from '../../theme/mobileTheme';

interface Props {
  tokens: MobileThemeTokens;
  onBack: () => void;
  onLockDesk: () => void;
}

const ACCENT_PRESETS = [
  { label: 'Blue', color: '#2563EB' },
  { label: 'Emerald', color: '#059669' },
  { label: 'Violet', color: '#7C3AED' },
  { label: 'Amber', color: '#D97706' },
  { label: 'Rose', color: '#E11D48' },
  { label: 'Cyan', color: '#0891B2' },
];

export const SettingsModuleScreen: React.FC<Props> = ({
  tokens,
  onBack,
  onLockDesk,
}) => {
  const langCtx = useLanguage() as any;
  const { t, language } = langCtx;
  const {
    theme,
    setTheme,
    accentColor,
    setAccentColor,
    isShopOpen,
    toggleShopOpen,
  } = useTheme();

  const [enableGst, setEnableGst] = useState(false);
  const [gstPercent, setGstPercent] = useState('18');
  const [defaultWarranty, setDefaultWarranty] = useState('12');

  const handleSelectLanguage = (targetLang: 'en' | 'hi') => {
    if (language === targetLang) return;
    if (typeof langCtx?.setLanguage === 'function') {
      langCtx.setLanguage(targetLang);
    } else if (typeof langCtx?.toggleLanguage === 'function') {
      langCtx.toggleLanguage();
    }
  };

  const handleSavePreferences = () => {
    Alert.alert(
      t('Saved', 'सेव हुआ'),
      t('Shop preferences updated successfully.', 'दुकान प्राथमिकताएं सुरक्षित हो गईं।')
    );
  };

  const handleTriggerLock = () => {
    if (typeof onLockDesk === 'function') {
      onLockDesk();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <ArrowLeft size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Owner Settings', 'मालिक सेटिंग्स')}
          </Text>
          <Text style={[styles.sub, { color: tokens.textMuted }]}>
            {t('App configuration & preferences', 'ऐप कॉन्फ़िगरेशन व प्राथमिकताएं')}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <DashboardCard tokens={tokens} style={styles.card}>
          <View style={styles.secHead}>
            <Moon size={16} color={tokens.accent} />
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Appearance & Theme', 'थीम व डिस्प्ले')}
            </Text>
          </View>

          <View style={styles.themeRow}>
            {(['light', 'dark', 'black'] as AppThemeMode[]).map((m) => {
              const active = theme === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setTheme(m)}
                  activeOpacity={0.8}
                  style={[
                    styles.themePill,
                    {
                      backgroundColor: active ? tokens.accent : tokens.subtleBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.themePillText,
                      { color: active ? '#FFFFFF' : tokens.textSecondary },
                    ]}
                  >
                    {m.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

          <View style={styles.secHead}>
            <Palette size={16} color={tokens.accent} />
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Accent Color', 'मुख्य रंग')}
            </Text>
          </View>

          <View style={styles.accentsRow}>
            {ACCENT_PRESETS.map((p) => {
              const isSel = accentColor === p.color;
              return (
                <TouchableOpacity
                  key={p.color}
                  onPress={() => setAccentColor(p.color)}
                  activeOpacity={0.8}
                  style={[
                    styles.colorCircle,
                    {
                      backgroundColor: p.color,
                      borderColor: isSel ? tokens.textPrimary : 'transparent',
                    },
                  ]}
                >
                  {isSel && <Check size={14} color="#FFFFFF" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </DashboardCard>

        <DashboardCard tokens={tokens} style={styles.card}>
          <View style={styles.secHead}>
            <Globe size={16} color={tokens.accent} />
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Language', 'भाषा')}
            </Text>
          </View>

          <View style={styles.themeRow}>
            {(['en', 'hi'] as const).map((l) => {
              const active = language === l;
              return (
                <TouchableOpacity
                  key={l}
                  onPress={() => handleSelectLanguage(l)}
                  activeOpacity={0.8}
                  style={[
                    styles.themePill,
                    { backgroundColor: active ? tokens.accent : tokens.subtleBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.themePillText,
                      { color: active ? '#FFFFFF' : tokens.textSecondary },
                    ]}
                  >
                    {l === 'en' ? 'English' : 'हिंदी'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </DashboardCard>

        <DashboardCard tokens={tokens} style={styles.card}>
          <View style={styles.secHead}>
            <Store size={16} color={tokens.accent} />
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Shop Online State', 'दुकान स्थिति')}
            </Text>
          </View>

          <View style={styles.shopToggleRow}>
            <Text style={[styles.shopStatusLabel, { color: tokens.textPrimary }]}>
              {isShopOpen
                ? t('Store is Currently Open', 'दुकान खुली है')
                : t('Store is Currently Closed', 'दुकान बंद है')}
            </Text>
            <TouchableOpacity
              onPress={toggleShopOpen}
              activeOpacity={0.8}
              style={[
                styles.toggleBtn,
                { backgroundColor: isShopOpen ? '#059669' : '#DC2626' },
              ]}
            >
              <Text style={styles.toggleBtnText}>
                {isShopOpen ? t('Mark Closed', 'बंद करें') : t('Mark Open', 'खोलें')}
              </Text>
            </TouchableOpacity>
          </View>
        </DashboardCard>

        <DashboardCard tokens={tokens} style={styles.card}>
          <View style={styles.secHead}>
            <ShieldCheck size={16} color={tokens.accent} />
            <Text style={[styles.secTitle, { color: tokens.textPrimary }]}>
              {t('Billing & Warranty Defaults', 'बिलिंग व वारंटी सेटिंग्स')}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setEnableGst((v) => !v)}
            activeOpacity={0.8}
            style={styles.checkRow}
          >
            <View
              style={[
                styles.checkBox,
                {
                  borderColor: tokens.accent,
                  backgroundColor: enableGst ? tokens.accent : 'transparent',
                },
              ]}
            >
              {enableGst && <Check size={12} color="#FFFFFF" />}
            </View>
            <Text style={[styles.checkLabel, { color: tokens.textPrimary }]}>
              {t('Enable GST Calculation on Invoices', 'बिल पर GST लागू करें')}
            </Text>
          </TouchableOpacity>

          {enableGst && (
            <View style={styles.inputRow}>
              <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>
                GST Rate (%):
              </Text>
              <TextInput
                value={gstPercent}
                onChangeText={setGstPercent}
                keyboardType="numeric"
                style={[
                  styles.smallInput,
                  {
                    backgroundColor: tokens.subtleBg,
                    color: tokens.textPrimary,
                    borderColor: tokens.cardBorder,
                  },
                ]}
              />
            </View>
          )}

          <View style={styles.inputRow}>
            <Text style={[styles.fLabel, { color: tokens.textSecondary }]}>
              {t('Default Warranty (Months):', 'डिफ़ॉल्ट वारंटी (माह):')}
            </Text>
            <TextInput
              value={defaultWarranty}
              onChangeText={setDefaultWarranty}
              keyboardType="numeric"
              style={[
                styles.smallInput,
                {
                  backgroundColor: tokens.subtleBg,
                  color: tokens.textPrimary,
                  borderColor: tokens.cardBorder,
                },
              ]}
            />
          </View>

          <TouchableOpacity
            onPress={handleSavePreferences}
            activeOpacity={0.85}
            style={[styles.saveBtn, { backgroundColor: tokens.accent }]}
          >
            <Check size={16} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>
              {t('Save Preferences', 'प्राथमिकताएं सेव करें')}
            </Text>
          </TouchableOpacity>
        </DashboardCard>

        {/* Lock Owner Desk Button: Calls onLockDesk directly to return to Customer View */}
        <TouchableOpacity
          onPress={handleTriggerLock}
          activeOpacity={0.8}
          style={[styles.lockRow, { backgroundColor: 'rgba(220, 38, 38, 0.08)' }]}
        >
          <Lock size={16} color="#DC2626" />
          <Text style={styles.lockRowText}>
            {t('Lock Owner Desk Now', 'मालिक डेस्क अभी लॉक करें')}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  content: { paddingHorizontal: 18, paddingBottom: 130, gap: 14 },
  card: { padding: 14, gap: 10 },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  secTitle: { fontSize: 14, fontWeight: '800' },
  themeRow: { flexDirection: 'row', gap: 8 },
  themePill: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themePillText: { fontSize: 12, fontWeight: '800' },
  divider: { height: 1, marginVertical: 2 },
  accentsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginVertical: 4,
  },
  colorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  shopStatusLabel: { fontSize: 13, fontWeight: '700' },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  toggleBtnText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 2,
  },
  checkBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: { fontSize: 12.5, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fLabel: { fontSize: 12.5 },
  smallInput: {
    width: 68,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    height: 42,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  lockRow: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  lockRowText: { color: '#DC2626', fontSize: 13.5, fontWeight: '800' },
});