import { useEffect, useCallback, useRef } from 'react';
import Geolocation from '@react-native-community/geolocation';
import { useAlarmStore } from '../store/alarmStore';
import { useSettingsStore } from '../store/settingsStore';
import LocationService from '../services/LocationService';
import AlarmService from '../services/AlarmService';
import { requestLocationPermissions, requestNotificationPermission } from '../services/PermissionService';
import { promptBatteryOptimization } from '../services/BatteryOptimizationService';
import { calculateDistance } from '../utils/distance';
import { Analytics } from '../utils/analytics';
import { friendlyLocationError } from '../utils/errorMessages';
import type { TrackingTarget } from '../types';

const AUTO_DISMISS_DISTANCE = 300; // metre — bu kadar uzaklaşınca alarm susar

export function useAlarmTracking() {
  const {
    activeAlarms,
    updateLocation,
    setLocationError,
    setDistances,
    updateAlarmStatus,
    setTriggeredAlarm,
    dismissAlarm,
    clearActiveAlarms,
  } = useAlarmStore();
  const { alarmSound } = useSettingsStore();
  const autoDismissRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopAutoDismiss = useCallback(() => {
    if (autoDismissRef.current !== null) {
      clearInterval(autoDismissRef.current);
      autoDismissRef.current = null;
    }
  }, []);

  const stopTracking = useCallback(async () => {
    stopAutoDismiss();
    await LocationService.stopTracking();
  }, [stopAutoDismiss]);

  const startTracking = useCallback(async () => {
    if (activeAlarms.length === 0) return;

    // ── 1. Permissions ───────────────────────────────────────────────────────
    try {
      const permLevel = await requestLocationPermissions();
      if (permLevel === 'denied') {
        const msg = 'Konum izni verilmedi. Alarm başlatılamıyor.';
        setLocationError(msg);
        updateAlarmStatus('idle');
        Analytics.track('permission_denied');
        return;
      }
      Analytics.track('permission_granted', { level: permLevel });
    } catch {
      // İzin akışında hata olsa bile devam et — watchPosition kendi izin hatasını verir
    }

    // ── 2. Notification permission (Android 13+) ─────────────────────────
    try { await requestNotificationPermission(); } catch { /* non-fatal */ }

    // ── 3. Battery optimisation (Android, one-shot) ───────────────────────
    try { await promptBatteryOptimization(); } catch { /* non-fatal */ }

    // ── 4. Start ─────────────────────────────────────────────────────────────
    try { await AlarmService.setupChannels(); } catch { /* non-fatal */ }
    updateAlarmStatus('searching');

    const targets: TrackingTarget[] = activeAlarms.map(a => ({
      alarmId:          a.id,
      coordinates:      a.stop.coordinates,
      baseRadiusMeters: a.radiusMeters,
      stopName:         a.stop.name,
    }));

    Analytics.track('alarm_started', {
      count:     activeAlarms.length,
      stopNames: activeAlarms.map(a => a.stop.name).join(', '),
    });

    await LocationService.startTracking(
      targets,

      // onProximity
      async (alarmId, stopName) => {
        const triggered = activeAlarms.find(a => a.id === alarmId);
        if (!triggered) return;
        setTriggeredAlarm(triggered);
        Analytics.track('alarm_triggered', { stopName });
        await AlarmService.triggerAlarm(stopName, alarmSound);

        // 3 sn bekle (alarm çalsın), sonra her 1.5 sn'de konum kontrol et.
        // Duraktan uzaklaşırsa otomatik sus.
        stopAutoDismiss();
        const stopCoords = triggered.stop.coordinates;
        const dismissRadius = Math.max(triggered.radiusMeters, AUTO_DISMISS_DISTANCE);
        setTimeout(() => {
          autoDismissRef.current = setInterval(() => {
            Geolocation.getCurrentPosition(
              pos => {
                const dist = calculateDistance(
                  { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
                  stopCoords,
                );
                if (dist > dismissRadius) {
                  stopAutoDismiss();
                  AlarmService.stopAlarm().then(() => dismissAlarm());
                }
              },
              () => { /* GPS hatası — devam et */ },
              { enableHighAccuracy: false, timeout: 5000, maximumAge: 0 },
            );
          }, 1500);
        }, 3000);
      },

      // onLocationUpdate
      async (coords, speedMs, distances) => {
        updateLocation(coords);
        setDistances(distances, speedMs);
        updateAlarmStatus('tracking');
      },

      // onError
      (errorMsg: string) => {
        setLocationError(errorMsg);
        // Don't drop to idle — location errors can be transient (GPS signal loss)
        // Only transition to idle if tracking hasn't started at all.
      },
    );
  }, [activeAlarms]);

  // Re-start tracking whenever the activeAlarms set changes
  useEffect(() => {
    if (activeAlarms.length > 0) {
      startTracking().catch(err => {
        setLocationError(friendlyLocationError(err));
        updateAlarmStatus('idle');
        Analytics.track('alarm_cancelled', { reason: String(err) });
      });
    } else {
      stopTracking();
    }
    return () => { stopTracking(); stopAutoDismiss(); };
  }, [activeAlarms.map(a => a.id).join(',')]);

  // Notification action buttons while app is foregrounded
  useEffect(() => {
    const unsub = AlarmService.onForegroundEvent((type, detail) => {
      const { EventType } = require('@notifee/react-native');
      const actionId = detail?.pressAction?.id;
      if (type === EventType.ACTION_PRESS) {
        if (actionId === 'cancel') {
          Analytics.track('alarm_cancelled', { source: 'notification' });
          stopTracking().then(() => clearActiveAlarms());
        }
        if (actionId === 'stop_alarm') {
          AlarmService.stopAlarm().then(() => dismissAlarm());
        }
      }
      // Bildirim X ile kapatılırsa alarmı durdur
      if (type === EventType.DISMISSED) {
        AlarmService.stopAlarm().then(() => dismissAlarm());
      }
    });
    return () => unsub();
  }, [dismissAlarm, stopTracking, clearActiveAlarms]);

  return { startTracking, stopTracking };
}
