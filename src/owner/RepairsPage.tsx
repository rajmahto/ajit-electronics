import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, Platform } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useRepair } from '../context/RepairContext';

export const RepairsPage: React.FC = () => {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const { acceptedRequests } = useRepair();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('Active & Accepted Repairs', 'स्वीकृत व चालू रिपेयर')}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {t('Items accepted for shop inspection and repair.', 'जांच व रिपेयर के लिए स्वीकार किए गए सामान।')}
        </Text>
      </View>

      {acceptedRequests.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}>
          <Text style={[styles.empty, { color: colors.textMuted }]}>
            {t('No accepted repairs yet.', 'अभी कोई स्वीकृत रिपेयर नहीं है।')}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {acceptedRequests.map((item) => (
            <View
              key={item.id}
              style={[styles.card, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}
            >
              <Text style={styles.token}>{item.token}</Text>
              <Text style={[styles.name, { color: colors.text }]}>{item.customerName}</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {item.itemType} • {item.phone}
              </Text>
              {item.note ? <Text style={[styles.note, { color: colors.text }]}>{item.note}</Text> : null}
              {item.photoUri ? (
                <Image source={{ uri: item.photoUri }} style={styles.img} resizeMode="cover" />
              ) : null}
            </View>
          ))}
        </View>
      )}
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
  contentContainer: { paddingHorizontal: 20, paddingTop: 58, paddingBottom: 124, gap: 18 },
  header: { gap: 4 },
  title: { fontSize: 21, fontWeight: '800' },
  sub: { fontSize: 12.5 },
  list: { gap: 14 },
  card: { padding: 18, borderRadius: 22, borderWidth: 1, gap: 6, ...cardShadow },
  token: { fontSize: 13.5, fontWeight: '800', color: '#2563EB' },
  name: { fontSize: 16.5, fontWeight: '800' },
  meta: { fontSize: 12.5, fontWeight: '600' },
  note: { fontSize: 13 },
  img: { width: '100%', height: 150, borderRadius: 14, marginTop: 6 },
  empty: { textAlign: 'center', fontSize: 13, paddingVertical: 10 },
});