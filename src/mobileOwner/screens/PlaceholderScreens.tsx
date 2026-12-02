import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Package,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  Wrench,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { GlassCard } from '../components/glass/GlassCard';
import type { MobileGlassTheme } from '../theme/glassTheme';
import type { MoreModuleKey } from '../navigation/mobileOwnerNavigation';

interface PhaseScreenProps {
  glass: MobileGlassTheme;
  phaseLabel: string;
  title: string;
  subtitle: string;
}

const PhasePlaceholderCard: React.FC<PhaseScreenProps> = ({
  glass,
  phaseLabel,
  title,
  subtitle,
}) => {
  return (
    <GlassCard glass={glass} highlighted>
      <View style={styles.cardStack}>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: glass.accentSoft,
              borderColor: glass.accentBorder,
              borderWidth: glass.hairlineWidth,
            },
          ]}
        >
          <Text style={[styles.badgeText, { color: glass.accent }]}>
            {phaseLabel}
          </Text>
        </View>
        <Text style={[styles.title, { color: glass.textPrimary }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: glass.textSecondary }]}>
          {subtitle}
        </Text>
      </View>
    </GlassCard>
  );
};

export const DashboardPlaceholderScreen: React.FC<{
  glass: MobileGlassTheme;
}> = ({ glass }) => {
  const { t } = useLanguage();
  return (
    <PhasePlaceholderCard
      glass={glass}
      phaseLabel={t('PHASE 1 • FOUNDATION', 'फेज 1 • फाउंडेशन')}
      title={t('Dashboard Shell Ready', 'डैशबोर्ड शेल तैयार')}
      subtitle={t(
        'KPI cards, sales analytics, quick actions, and live activity will be built in Phase 2.',
        'KPI कार्ड, बिक्री एनालिटिक्स, क्विक एक्शन और ताज़ा गतिविधि फेज 2 में बनेंगे।'
      )}
    />
  );
};

export const BillingPlaceholderScreen: React.FC<{
  glass: MobileGlassTheme;
}> = ({ glass }) => {
  const { t } = useLanguage();
  return (
    <GlassCard glass={glass}>
      <View style={styles.cardStack}>
        <View style={styles.rowIcon}>
          <ReceiptText size={20} color={glass.accent} />
          <Text style={[styles.title, { color: glass.textPrimary }]}>
            {t('Billing & POS Shell', 'बिलिंग व POS शेल')}
          </Text>
        </View>
        <Text style={[styles.subtitle, { color: glass.textSecondary }]}>
          {t(
            'Mobile POS billing, stock validation, warranty creation, and invoice history will be added in upcoming phases.',
            'मोबाइल POS बिलिंग, स्टॉक जांच, वारंटी और बिल हिस्ट्री आगे के फेज में जुड़ेंगे।'
          )}
        </Text>
      </View>
    </GlassCard>
  );
};

export const StockPlaceholderScreen: React.FC<{
  glass: MobileGlassTheme;
}> = ({ glass }) => {
  const { t } = useLanguage();
  return (
    <GlassCard glass={glass}>
      <View style={styles.cardStack}>
        <View style={styles.rowIcon}>
          <Package size={20} color={glass.accent} />
          <Text style={[styles.title, { color: glass.textPrimary }]}>
            {t('Stock & Products Shell', 'स्टॉक व सामान शेल')}
          </Text>
        </View>
        <Text style={[styles.subtitle, { color: glass.textSecondary }]}>
          {t(
            'Product catalog, image picker, stock adjustments, and inventory filters will be added in the stock phase.',
            'प्रोडक्ट कैटलॉग, फोटो पिकर, स्टॉक अपडेट और फिल्टर स्टॉक फेज में आएंगे।'
          )}
        </Text>
      </View>
    </GlassCard>
  );
};

export const MorePlaceholderScreen: React.FC<{
  glass: MobileGlassTheme;
  activeModule: MoreModuleKey;
  onSelectModule: (mod: MoreModuleKey) => void;
}> = ({ glass, activeModule, onSelectModule }) => {
  const { t } = useLanguage();

  const modules: {
    key: Exclude<MoreModuleKey, 'menu'>;
    en: string;
    hi: string;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }[] = [
    { key: 'customers', en: 'Customers', hi: 'ग्राहक', Icon: Users },
    { key: 'purchases', en: 'Purchases', hi: 'खरीद', Icon: ShoppingCart },
    { key: 'analytics', en: 'Analytics & P/L', hi: 'रिपोर्ट व लाभ-हानि', Icon: BarChart3 },
    { key: 'warranty', en: 'Warranty', hi: 'वारंटी', Icon: ShieldCheck },
    { key: 'repairs', en: 'Repairs & Requests', hi: 'रिपेयर व रिक्वेस्ट', Icon: Wrench },
    { key: 'settings', en: 'Settings', hi: 'सेटिंग्स', Icon: Settings },
  ];

  if (activeModule === 'menu') {
    return (
      <View style={styles.listStack}>
        {modules.map(({ key, en, hi, Icon }) => (
          <GlassCard key={key} glass={glass}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onSelectModule(key)}
              style={styles.moduleRow}
            >
              <View style={styles.rowIcon}>
                <Icon size={18} color={glass.accent} />
                <Text style={[styles.moduleTitle, { color: glass.textPrimary }]}>
                  {t(en, hi)}
                </Text>
              </View>
              <ChevronRight size={18} color={glass.textSecondary} />
            </TouchableOpacity>
          </GlassCard>
        ))}
      </View>
    );
  }

  const current = modules.find((m) => m.key === activeModule);

  return (
    <View style={styles.listStack}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => onSelectModule('menu')}
        style={[
          styles.backBtn,
          {
            backgroundColor: glass.subtleSectionBg,
            borderColor: glass.glassBorder,
            borderWidth: glass.hairlineWidth,
          },
        ]}
      >
        <ArrowLeft size={16} color={glass.accent} />
        <Text style={[styles.backText, { color: glass.accent }]}>
          {t('Back to More', 'वापस जाएं')}
        </Text>
      </TouchableOpacity>

      <PhasePlaceholderCard
        glass={glass}
        phaseLabel={t('PHASE 1 • ROUTE READY', 'फेज 1 • रूट तैयार')}
        title={current ? t(current.en, current.hi) : activeModule}
        subtitle={t(
          'Dedicated sub-screen foundation is wired. Full workflow will be implemented in its dedicated phase.',
          'सब-स्क्रीन रूट तैयार है। इसका पूरा कार्यप्रवाह संबंधित फेज में बनाया जाएगा।'
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  cardStack: {
    gap: 10,
  },
  listStack: {
    gap: 12,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  rowIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  backBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
  },
});