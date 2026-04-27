import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alarm, AlarmStatus, Coordinates, LocationState, Stop } from '../types';
import { STORAGE_KEYS, DEFAULT_RADIUS_METERS } from '../constants';
import { StorageService } from '../services/StorageService';

interface AlarmStore {
  // ── Alarm catalogue ────────────────────────────────────────────
  alarms: Alarm[];
  addAlarm: (stop: Stop, radiusMeters?: number) => Alarm;
  removeAlarm: (id: string) => void;

  // ── Active tracking (may be 1–3 simultaneous) ─────────────────
  activeAlarms: Alarm[];            // all currently tracking
  activeAlarm:  Alarm | null;       // the one that triggered (shown in AlarmScreen)
  alarmStatus:  AlarmStatus;
  distancesToTargets: Record<string, number>; // alarmId → metres
  speedMs: number;                  // current vehicle speed from GPS

  addActiveAlarm:    (alarm: Alarm) => void;
  removeActiveAlarm: (id: string) => void;
  clearActiveAlarms: () => void;
  setTriggeredAlarm: (alarm: Alarm) => void;   // called when any target is reached
  updateAlarmStatus: (status: AlarmStatus) => void;
  dismissAlarm:      () => void;

  // ── Location ───────────────────────────────────────────────────
  location:         LocationState;
  updateLocation:   (coords: Coordinates, accuracy?: number) => void;
  setLocationError: (error: string) => void;
  setDistances:     (distances: Record<string, number>, speedMs: number) => void;

  // ── Recents (search dropdown) ──────────────────────────────────
  recentStops:  Stop[];
  addRecentStop:(stop: Stop) => void;
}

export const useAlarmStore = create<AlarmStore>()(
  persist(
    (set, get) => ({
      alarms:             [],
      activeAlarms:       [],
      activeAlarm:        null,
      alarmStatus:        'idle',
      distancesToTargets: {},
      speedMs:            0,
      location: {
        coordinates: null,
        accuracy:    null,
        heading:     null,
        speed:       null,
        timestamp:   null,
        error:       null,
      },
      recentStops: [],

      // ── Alarm catalogue ──────────────────────────────────────────

      addAlarm: (stop, radiusMeters = DEFAULT_RADIUS_METERS) => {
        const alarm: Alarm = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          stop,
          radiusMeters,
          isActive:          true,
          createdAt:         Date.now(),
          soundEnabled:      true,
          vibrationEnabled:  true,
        };
        set(s => ({ alarms: [alarm, ...s.alarms].slice(0, 20) }));
        return alarm;
      },

      removeAlarm: id =>
        set(s => ({ alarms: s.alarms.filter(a => a.id !== id) })),

      // ── Active tracking ──────────────────────────────────────────

      addActiveAlarm: alarm => {
        set(s => {
          const next = [...s.activeAlarms.filter(a => a.id !== alarm.id), alarm];
          // Persist first alarm as the recoverable state
          StorageService.saveAlarmState(next[0]);
          return { activeAlarms: next, alarmStatus: 'searching' };
        });
      },

      removeActiveAlarm: id => {
        set(s => {
          const next = s.activeAlarms.filter(a => a.id !== id);
          const { [id]: _, ...restDists } = s.distancesToTargets;
          if (next.length === 0) {
            StorageService.clearAlarmState();
            return { activeAlarms: [], alarmStatus: 'idle', distancesToTargets: {} };
          }
          StorageService.saveAlarmState(next[0]);
          return { activeAlarms: next, distancesToTargets: restDists };
        });
      },

      clearActiveAlarms: () => {
        StorageService.clearAlarmState();
        set({ activeAlarms: [], activeAlarm: null, alarmStatus: 'idle', distancesToTargets: {} });
      },

      setTriggeredAlarm: alarm =>
        set({ activeAlarm: alarm, alarmStatus: 'triggered' }),

      updateAlarmStatus: status => set({ alarmStatus: status }),

      dismissAlarm: () => {
        StorageService.clearAlarmState();
        set({ activeAlarm: null, activeAlarms: [], alarmStatus: 'idle', distancesToTargets: {} });
      },

      // ── Location ─────────────────────────────────────────────────

      updateLocation: (coords, accuracy) =>
        set(s => ({
          location: {
            ...s.location,
            coordinates: coords,
            accuracy:    accuracy ?? null,
            timestamp:   Date.now(),
            error:       null,
          },
        })),

      setLocationError: error =>
        set(s => ({ location: { ...s.location, error } })),

      setDistances: (distances, speedMs) =>
        set({ distancesToTargets: distances, speedMs }),

      // ── Recents ──────────────────────────────────────────────────

      addRecentStop: stop =>
        set(s => ({
          recentStops: [stop, ...s.recentStops.filter(r => r.id !== stop.id)].slice(0, 10),
        })),
    }),
    {
      name: STORAGE_KEYS.ALARMS,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: s => ({ alarms: s.alarms, recentStops: s.recentStops }),
    },
  ),
);
