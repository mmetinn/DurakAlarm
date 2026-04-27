import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface PremiumStore {
  isPremium: boolean;
  // Dev-only toggle — removed in production builds via feature flag
  devTogglePremium: () => void;
  // Called by RevenueCat purchase flow (TODO: wire up in future)
  setPremium: (value: boolean) => void;
}

export const usePremiumStore = create<PremiumStore>()(
  persist(
    set => ({
      isPremium: false,
      devTogglePremium: () => set(s => ({ isPremium: !s.isPremium })),
      setPremium: (value: boolean) => set({ isPremium: value }),
    }),
    {
      name: '@DurakAlarm:premium',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: s => ({ isPremium: s.isPremium }),
    },
  ),
);
