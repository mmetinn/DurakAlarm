import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { usePremiumStore } from '../store/premiumStore';
import { Colors } from '../constants';

// TODO: Replace mock purchase logic with RevenueCat:
//   import Purchases from 'react-native-purchases';
//   const offerings = await Purchases.getOfferings();
//   await Purchases.purchasePackage(pkg);
//   const info = await Purchases.getCustomerInfo();
//   setPremium(info.entitlements.active['premium'] !== undefined);

const FEATURES = [
  {
    icon: '📍',
    title: 'Çoklu Nokta Alarmı',
    free: '1 aktif nokta',
    premium: '3 aktif nokta — aktarmalı yolculuk için',
  },
  {
    icon: '⚡',
    title: 'Hız Bazlı Erken Uyarı',
    free: 'Sabit alarm mesafesi',
    premium: 'Araç hızına göre otomatik genişleyen mesafe',
  },
  {
    icon: '⭐',
    title: 'Favori Noktalar',
    free: 'Yok',
    premium: 'Sınırsız kaydedilmiş favori',
  },
  {
    icon: '🔕',
    title: 'Sessiz Mod Garantisi',
    free: 'Standart',
    premium: 'Kritik ses seviyesi kilidi',
  },
];

export default function PremiumScreen() {
  const { isPremium, devTogglePremium, setPremium } = usePremiumStore();

  const handlePurchase = (_plan: 'monthly' | 'yearly') => {
    // TODO: wire up RevenueCat purchase flow here
    setPremium(true);
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.crown}>👑</Text>
        <Text style={styles.headerTitle}>DurakAlarm Premium</Text>
        <Text style={styles.headerSub}>
          Daha akıllı yolculuk. Hiç durağı kaçırma.
        </Text>
      </View>

      {/* Active badge */}
      {isPremium && (
        <View style={styles.activeBadge}>
          <Text style={styles.activeBadgeText}>✅ Premium aktif</Text>
        </View>
      )}

      {/* Feature comparison */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>ÖZELLİKLER</Text>
        {FEATURES.map(f => (
          <View key={f.title} style={styles.featureRow}>
            <Text style={styles.featureIcon}>{f.icon}</Text>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureFree}>Ücretsiz: {f.free}</Text>
              <Text style={styles.featurePremium}>Premium: {f.premium}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Pricing */}
      {!isPremium && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PLAN SEÇ</Text>

          <TouchableOpacity
            style={styles.planCard}
            onPress={() => handlePurchase('monthly')}
          >
            <View>
              <Text style={styles.planName}>Aylık Plan</Text>
              <Text style={styles.planNote}>İstediğinde iptal et</Text>
            </View>
            <View style={styles.planPriceBlock}>
              <Text style={styles.planPrice}>29₺</Text>
              <Text style={styles.planPeriod}>/ay</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.planCard, styles.planCardHighlight]}
            onPress={() => handlePurchase('yearly')}
          >
            <View>
              <Text style={[styles.planName, styles.planNameHighlight]}>Yıllık Plan</Text>
              <Text style={[styles.planNote, { color: Colors.primary }]}>
                Aylığa göre %43 tasarruf
              </Text>
            </View>
            <View style={styles.planPriceBlock}>
              <Text style={[styles.planPrice, styles.planNameHighlight]}>199₺</Text>
              <Text style={[styles.planPeriod, { color: Colors.primary }]}>/yıl</Text>
            </View>
          </TouchableOpacity>

          <Text style={styles.disclaimer}>
            Ödeme App Store / Google Play üzerinden gerçekleşir.
            Abonelik otomatik yenilenir; dilediğinizde iptal edebilirsiniz.
          </Text>
        </View>
      )}

      {/* Dev toggle — visible only in __DEV__ builds */}
      {__DEV__ && (
        <View style={styles.devSection}>
          <Text style={styles.devLabel}>🛠 Developer</Text>
          <TouchableOpacity style={styles.devBtn} onPress={devTogglePremium}>
            <Text style={styles.devBtnText}>
              {isPremium ? 'Premium\'ı Kapat (dev)' : 'Premium\'ı Aç (dev)'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 20, gap: 24, paddingBottom: 48 },

  header: { alignItems: 'center', gap: 8, paddingTop: 12 },
  crown: { fontSize: 56 },
  headerTitle: { color: Colors.text, fontSize: 26, fontWeight: '900' },
  headerSub: {
    color: Colors.textSub, fontSize: 14, textAlign: 'center', lineHeight: 20,
  },

  activeBadge: {
    backgroundColor: Colors.success + '22',
    borderRadius: 14, padding: 12, alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.success + '60',
  },
  activeBadgeText: { color: Colors.success, fontSize: 15, fontWeight: '800' },

  section: { gap: 12 },
  sectionTitle: {
    color: Colors.textMuted, fontSize: 11, fontWeight: '800',
    textTransform: 'uppercase', letterSpacing: 1,
  },

  featureRow: {
    flexDirection: 'row', gap: 14,
    backgroundColor: Colors.bgCard, borderRadius: 16,
    padding: 14, borderWidth: 1, borderColor: Colors.border,
  },
  featureIcon: { fontSize: 28, marginTop: 2 },
  featureText: { flex: 1, gap: 3 },
  featureTitle: { color: Colors.text, fontSize: 14, fontWeight: '800' },
  featureFree: { color: Colors.textMuted, fontSize: 12, fontWeight: '600' },
  featurePremium: { color: Colors.primary, fontSize: 12, fontWeight: '700' },

  planCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: 18,
    padding: 18, borderWidth: 1.5, borderColor: Colors.border,
  },
  planCardHighlight: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryGlow,
  },
  planName: { color: Colors.text, fontSize: 16, fontWeight: '800' },
  planNameHighlight: { color: Colors.primary },
  planNote: { color: Colors.textMuted, fontSize: 12, fontWeight: '600', marginTop: 2 },
  planPriceBlock: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  planPrice: { color: Colors.text, fontSize: 28, fontWeight: '900' },
  planPeriod: { color: Colors.textMuted, fontSize: 14, fontWeight: '600', paddingBottom: 4 },

  disclaimer: {
    color: Colors.textMuted, fontSize: 11, textAlign: 'center', lineHeight: 16,
  },

  devSection: {
    gap: 10, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 20,
  },
  devLabel: { color: Colors.textMuted, fontSize: 11, fontWeight: '800' },
  devBtn: {
    backgroundColor: Colors.warning + '22', borderRadius: 14,
    padding: 12, alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.warning + '80',
  },
  devBtnText: { color: Colors.warning, fontSize: 14, fontWeight: '800' },
});
