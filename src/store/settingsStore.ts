import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AlarmSoundOption } from '../constants';

interface SettingsStore {
  alarmSound: AlarmSoundOption;
  setAlarmSound: (sound: AlarmSoundOption) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    set => ({
      alarmSound: 'default',
      setAlarmSound: (sound) => set({ alarmSound: sound }),
    }),
    {
      name: '@DurakAlarm:settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
