import { create } from 'zustand';

export type AppScreen = 'privacy' | 'home' | 'products' | 'settings';

type AppScreenState = {
  screen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  openPrivacy: () => void;
  openHome: () => void;
  openProducts: () => void;
  openSettings: () => void;
};

export const useAppScreenStore = create<AppScreenState>((set) => ({
  screen: 'privacy',
  setScreen: (screen) => set({ screen }),
  openPrivacy: () => set({ screen: 'privacy' }),
  openHome: () => set({ screen: 'home' }),
  openProducts: () => set({ screen: 'products' }),
  openSettings: () => set({ screen: 'settings' }),
}));