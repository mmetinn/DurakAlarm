import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Vibration, Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAlarmStore } from '../store/alarmStore';
import AlarmService from '../services/AlarmService';
import { formatDistance } from '../utils/distance';
import { Colors } from '../constants';
import { navigateTo } from '../navigation/navigationRef';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function AlarmScreen() {
  const { activeAlarm, activeAlarms, alarmStatus, distancesToTargets, dismissAlarm } = useAlarmStore();
  // triggered → activeAlarm is the specific stop that fired
  // tracking  → show first active alarm
  const displayAlarm   = activeAlarm ?? activeAlarms[0] ?? null;
  const distanceToTarget = displayAlarm ? distancesToTargets[displayAlarm.id] ?? null : null;

  const flashAnim  = useRef(new Animated.Value(0)).current;
  const scaleAnim  = useRef(new Animated.Value(0.8)).current;
  const pulseAnim  = useRef(new Animated.Value(1)).current;

  const isTriggered = alarmStatus === 'triggered';
  const isTracking  = alarmStatus === 'tracking' || alarmStatus === 'searching';

  // Triggered: flash background + scale-in
  useEffect(() => {
    if (!isTriggered) {
      flashAnim.setValue(0);
      scaleAnim.setValue(0.8);
      return;
    }

    Animated.spring(scaleAnim, {
      toValue: 1, useNativeDriver: true, tension: 60, friction: 7,
    }).start();

    const flash = Animated.loop(
      Animated.sequence([
        Animated.timing(flashAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(flashAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]),
    );
    flash.start();
    return () => flash.stop();
  }, [isTriggered]);

  // Tracking: gentle pulse on the status dot
  useEffect(() => {
    if (!isTracking) { pulseAnim.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.4, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isTracking]);

  // ─── Triggered: full-screen alarm blast ───────────────────────────────────

  if (isTriggered && displayAlarm) {
    const bgInterpolate = flashAnim.interpolate({
      inputRange:  [0, 1],
      outputRange: ['rgba(26,0,0,1)', 'rgba(60,10,0,1)'],
    });

    const handleStop = async () => {
      await AlarmService.stopAlarm();
      dismissAlarm();
      navigateTo('Harita');
    };

    return (
      <Animated.View style={[styles.triggeredContainer, { backgroundColor: bgInterpolate }]}>
        {/* Glow ring */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              opacity: flashAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.7] }),
              transform: [{
                scale: flashAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }),
              }],
            },
          ]}
        />

        <Animated.View style={[styles.triggeredContent, { transform: [{ scale: scaleAnim }] }]}>
          <Icon name="alarm-light" size={96} color="#ff3b00" />
          <Text style={styles.triggeredTitle}>UYANDIN MI?</Text>

          {/* Subtitle */}
          <View style={styles.distanceBadge}>
            <Text style={styles.distanceBadgeText}>
              {displayAlarm.stop.name}
              {distanceToTarget !== null
                ? `'e ${formatDistance(distanceToTarget)} kaldı`
                : ' durağına yaklaştın!'}
            </Text>
          </View>
        </Animated.View>

        {/* DURDUR button — 1/3 of screen height */}
        <TouchableOpacity
          style={styles.stopBtn}
          onPress={handleStop}
          activeOpacity={0.8}
        >
          <Icon name="stop-circle" size={40} color="#ffffff" />
        <Text style={styles.stopBtnText}>DURDUR</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  // ─── Tracking / searching: compact status card ────────────────────────────

  if (isTracking && displayAlarm) {
    return (
      <View style={styles.trackingContainer}>
        <View style={styles.trackingCard}>
          {/* Pulsing dot */}
          <View style={styles.dotRow}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <Icon
                name={alarmStatus === 'searching' ? 'crosshairs-gps' : 'radar'}
                size={20}
                color={Colors.success}
              />
            </Animated.View>
            <Text style={styles.trackingStatus}>
              {alarmStatus === 'searching' ? 'GPS aranıyor...' : 'Takip ediliyor'}
            </Text>
          </View>

          <Text style={styles.trackingStopName}>{displayAlarm.stop.name}</Text>

          {distanceToTarget !== null && (
            <Text style={styles.trackingDistance}>
              {formatDistance(distanceToTarget)} uzakta
            </Text>
          )}

          <Text style={styles.trackingHint}>
            Telefonu cebine koyabilirsin — yaklaştığında alarm çalacak.
          </Text>
        </View>

        <View style={styles.alarmZoneRow}>
          <Text style={styles.alarmZoneLabel}>Alarm mesafesi</Text>
          <Text style={styles.alarmZoneValue}>{displayAlarm.radiusMeters} m</Text>
        </View>
      </View>
    );
  }

  // ─── Idle ─────────────────────────────────────────────────────────────────

  return (
    <View style={styles.idleContainer}>
      <Icon name="alarm-off" size={72} color={Colors.textMuted} />
      <Text style={styles.idleTitle}>Aktif alarm yok</Text>
      <Text style={styles.idleSub}>Harita sekmesinden bir durak seç ve alarm kur.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Triggered ──────────────────────────────────────────────────
  triggeredContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 80,
    paddingBottom: 48,
    paddingHorizontal: 24,
  },
  glowRing: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.15,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: '#ff3b00',
  },
  triggeredContent: {
    alignItems: 'center',
    gap: 20,
    flex: 1,
    justifyContent: 'center',
  },
  alarmEmoji: { fontSize: 96 },
  triggeredTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 2,
    textShadowColor: '#ff3b00',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  distanceBadge: {
    backgroundColor: 'rgba(255,59,0,0.25)',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255,100,0,0.5)',
  },
  distanceBadgeText: {
    color: '#ffaa70',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },

  // Big DURDUR button — fills 1/3 of screen height
  stopBtn: {
    width: '100%',
    height: SCREEN_HEIGHT / 3,
    backgroundColor: '#ff2200',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ff6644',
    shadowColor: '#ff2200',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.7,
    shadowRadius: 20,
    elevation: 16,
  },
  stopBtnText: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 2,
  },

  // ── Tracking ────────────────────────────────────────────────────
  trackingContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    padding: 24,
    gap: 20,
    justifyContent: 'center',
  },
  trackingCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 24,
    padding: 24,
    gap: 12,
    borderWidth: 1.5,
    borderColor: Colors.success + '60',
  },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: {
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: Colors.success,
  },
  trackingStatus: { color: Colors.success, fontSize: 13, fontWeight: '800' },
  trackingStopName: { color: Colors.text, fontSize: 22, fontWeight: '900' },
  trackingDistance: { color: Colors.primary, fontSize: 40, fontWeight: '900' },
  trackingHint: {
    color: Colors.textMuted, fontSize: 13, lineHeight: 20, fontWeight: '600',
  },

  alarmZoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  alarmZoneLabel: { color: Colors.textSub, fontSize: 13, fontWeight: '700' },
  alarmZoneValue: { color: Colors.primary, fontSize: 15, fontWeight: '900' },

  // ── Idle ────────────────────────────────────────────────────────
  idleContainer: {
    flex: 1, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center',
    gap: 12, padding: 32,
  },
  idleEmoji: { fontSize: 60 }, // kept for potential fallback
  idleTitle: { color: Colors.text, fontSize: 20, fontWeight: '900' },
  idleSub: {
    color: Colors.textMuted, fontSize: 14,
    textAlign: 'center', lineHeight: 20,
  },
});
