import { create } from 'zustand';

export type AppScreen = 'privacy' | 'privacy-info' | 'home' | 'products' | 'schedules' | 'settings' | 'reminder';

type AppScreenState = {
  screen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  openPrivacy: () => void;
  openPrivacyInfo: () => void;
  openHome: () => void;
  openProducts: () => void;
  openSchedules: () => void;
  openSettings: () => void;
};

export const useAppScreenStore = create<AppScreenState>((set) => ({
  screen: 'privacy',
  setScreen: (screen) => set({ screen }),
  openPrivacy: () => set({ screen: 'privacy' }),
  openPrivacyInfo: () => set({ screen: 'privacy-info' }),
  openHome: () => set({ screen: 'home' }),
  openProducts: () => set({ screen: 'products' }),
  openSchedules: () => set({ screen: 'schedules' }),
  openSettings: () => set({ screen: 'settings' }),
}));
