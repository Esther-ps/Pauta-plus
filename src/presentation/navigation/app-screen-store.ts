import { create } from 'zustand';

export type AppScreen =
  | 'privacy'
  | 'privacy-info'
  | 'home'
  | 'intakes'
  | 'products'
  | 'vademecum'
  | 'schedules'
  | 'settings'
  | 'reminder';

type AppScreenState = {
  screen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  openPrivacy: () => void;
  openPrivacyInfo: () => void;
  openHome: () => void;
  openIntakes: () => void;
  openProducts: () => void;
  openVademecum: () => void;
  openSchedules: () => void;
  openSettings: () => void;
};

export const useAppScreenStore = create<AppScreenState>((set) => ({
  screen: 'privacy',
  setScreen: (screen) => set({ screen }),
  openPrivacy: () => set({ screen: 'privacy' }),
  openPrivacyInfo: () => set({ screen: 'privacy-info' }),
  openHome: () => set({ screen: 'home' }),
  openIntakes: () => set({ screen: 'intakes' }),
  openProducts: () => set({ screen: 'products' }),
  openVademecum: () => set({ screen: 'vademecum' }),
  openSchedules: () => set({ screen: 'schedules' }),
  openSettings: () => set({ screen: 'settings' }),
}));
