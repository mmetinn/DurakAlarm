import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAlarmStore } from '../store/alarmStore';
import { useSettingsStore } from '../store/settingsStore';
import { Colors, ALARM_SOUND_OPTIONS } from '../constants';

export default function SettingsScreen() {
  const { alarms, removeAlarm } = useAlarmStore();
  const { alarmSound, setAlarmSound } = useSettingsStore();

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.content}>
      <View style={styles.pageTitleRow}>
        <Icon name="cog" size={22} color={Colors.primary} />
        <Text style={styles.pageTitle}>Ayarlar</Text>
      </View>

      {/* Alarm sesi */}
      <Section title="Alarm Sesi" icon="bell-ring-outline">
        {ALARM_SOUND_OPTIONS.map(opt => (
          <TouchableOpacity
            key={opt.id}
            style={[styles.soundRow, alarmSound === opt.id && styles.soundRowActive]}
            onPress={() => setAlarmSound(opt.id)}
          >
            <Text style={styles.soundIcon}>{opt.icon}</Text>
            <Text style={[styles.soundLabel, alarmSound === opt.id && styles.soundLabelActive]}>
              {opt.label}
            </Text>
            {alarmSound === opt.id && <Text style={styles.soundCheck}>✓</Text>}
          </TouchableOpacity>
        ))}
        <Text style={styles.soundHint}>
          Android'de ses düzeyini değiştirmek için bildirimlerin detayına gidin.
        </Text>
      </Section>

      {/* Kayıtlı alarmlar */}
      <Section title="Kayıtlı Alarmlar" icon="bookmark-multiple-outline">
        {alarms.length === 0 ? (
          <Text style={styles.empty}>Henüz kayıtlı alarm yok.</Text>
        ) : (
          alarms.map(alarm => (
            <View key={alarm.id} style={styles.alarmRow}>
              <View style={styles.alarmInfo}>
                <Text style={styles.alarmName}>{alarm.stop.name}</Text>
                <Text style={styles.alarmMeta}>
                  {alarm.radiusMeters} m • {new Date(alarm.createdAt).toLocaleDateString('tr-TR')}
                </Text>
              </View>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => removeAlarm(alarm.id)}>
                <Text style={styles.deleteBtnText}>🗑</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </Section>

      {/* İzinler */}
      <Section title="İzinler" icon="shield-check-outline">
        <Text style={styles.permText}>
          DurakAlarm, arka planda konum takibi yapabilmek için{' '}
          <Text style={{ color: Colors.primary }}>Her Zaman Konum</Text>{' '}
          iznine ihtiyaç duyar.
        </Text>
        <TouchableOpacity style={styles.linkBtn} onPress={() => Linking.openSettings()}>
          <Icon name="cog-outline" size={16} color={Colors.primary} />
          <Text style={styles.linkBtnText}>Uygulama Ayarlarını Aç</Text>
        </TouchableOpacity>
      </Section>

      {/* Hakkında */}
      <Section title="Hakkında" icon="information-outline">
        <InfoRow label="Uygulama" value="DurakAlarm v1.0.0" />
        <InfoRow label="Geliştirici" value="mmetin" />
        <InfoRow label="Platform" value="iOS & Android" />
        <TouchableOpacity
          style={styles.linkBtn}
          onPress={() => Linking.openURL('mailto:muhammetmmetin@gmail.com')}
        >
          <Icon name="email-outline" size={16} color={Colors.primary} />
          <Text style={styles.linkBtnText}>Geri Bildirim Gönder</Text>
        </TouchableOpacity>
      </Section>
    </ScrollView>
  );
}

function Section({ title, icon, children }: { title: string; icon?: string; children: React.ReactNode }) {
  return (
    <View style={sectionStyles.wrap}>
      <View style={sectionStyles.titleRow}>
        {icon && <Icon name={icon} size={14} color={Colors.textMuted} />}
        <Text style={sectionStyles.title}>{title}</Text>
      </View>
      <View style={sectionStyles.card}>{children}</View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={infoStyles.row}>
      <Text style={infoStyles.label}>{label}</Text>
      <Text style={infoStyles.value}>{value}</Text>
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  wrap: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: {
    color: Colors.textSub, fontSize: 12, fontWeight: '800',
    textTransform: 'uppercase', letterSpacing: 1,
  },
  card: {
    backgroundColor: Colors.bgCard, borderRadius: 18,
    padding: 16, gap: 12, borderWidth: 1, borderColor: Colors.border,
  },
});

const infoStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: Colors.textSub, fontSize: 14, fontWeight: '600' },
  value: { color: Colors.text, fontSize: 14, fontWeight: '700' },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  pageTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 },
  pageTitle: { color: Colors.text, fontSize: 20, fontWeight: '900' },
  empty: { color: Colors.textMuted, fontSize: 13, fontWeight: '600', textAlign: 'center' },

  soundRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 12, borderRadius: 14,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  soundRowActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryGlow },
  soundIcon: { fontSize: 22 },
  soundLabel: { flex: 1, color: Colors.textSub, fontSize: 14, fontWeight: '700' },
  soundLabelActive: { color: Colors.primary },
  soundCheck: { color: Colors.primary, fontSize: 16, fontWeight: '900' },
  soundHint: {
    color: Colors.textMuted, fontSize: 11, lineHeight: 16,
  },

  alarmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  alarmInfo: { flex: 1, gap: 2 },
  alarmName: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  alarmMeta: { color: Colors.textMuted, fontSize: 11, fontWeight: '600' },
  deleteBtn: { padding: 8 },
  deleteBtnText: { fontSize: 18 },

  permText: { color: Colors.textSub, fontSize: 13, lineHeight: 20 },

  linkBtn: {
    backgroundColor: Colors.bgCardLight, borderRadius: 14,
    padding: 12, alignItems: 'center', borderWidth: 1, borderColor: Colors.border,
    flexDirection: 'row', gap: 8, justifyContent: 'center',
  },
  linkBtnText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
});
