import { create } from 'zustand';
import type { MedicineBoxProductDraft } from '../../application/scan/medicine-box-label-view.js';

export type AppTab = 'today' | 'medication' | 'vademecum' | 'history' | 'settings';

export type AppScreen =
  | 'privacy'
  | 'privacy-info'
  | 'today'
  | 'history'
  | 'medication'
  | 'vademecum'
  | 'schedules'
  | 'settings'
  | 'reminder';

type AppScreenState = {
  screen: AppScreen;
  pendingVademecumNregistro: string | null;
  pendingProductDraft: MedicineBoxProductDraft | null;
  setScreen: (screen: AppScreen) => void;
  openPrivacy: () => void;
  openPrivacyInfo: () => void;
  openToday: () => void;
  openHistory: () => void;
  openMedication: () => void;
  openVademecum: () => void;
  openSchedules: () => void;
  openSettings: () => void;
  openVademecumWithNregistro: (nregistro: string) => void;
  openProductsWithDraft: (draft: MedicineBoxProductDraft) => void;
  takePendingVademecumNregistro: () => string | null;
  takePendingProductDraft: () => MedicineBoxProductDraft | null;
  /** Pestaña activa cuando la pantalla es una de las cinco principales. */
  activeTab: () => AppTab;
  openTab: (tab: AppTab) => void;
};

const TAB_SCREEN: Record<AppTab, AppScreen> = {
  today: 'today',
  medication: 'medication',
  vademecum: 'vademecum',
  history: 'history',
  settings: 'settings',
};

export const useAppScreenStore = create<AppScreenState>((set, get) => ({
  screen: 'privacy',
  pendingVademecumNregistro: null,
  pendingProductDraft: null,
  setScreen: (screen) => set({ screen }),
  openPrivacy: () => set({ screen: 'privacy' }),
  openPrivacyInfo: () => set({ screen: 'privacy-info' }),
  openToday: () => set({ screen: 'today' }),
  openHistory: () => set({ screen: 'history' }),
  openMedication: () => set({ screen: 'medication' }),
  openVademecum: () => set({ screen: 'vademecum' }),
  openSchedules: () => set({ screen: 'schedules' }),
  openSettings: () => set({ screen: 'settings' }),
  openVademecumWithNregistro: (nregistro) =>
    set({ screen: 'vademecum', pendingVademecumNregistro: nregistro }),
  openProductsWithDraft: (draft) => set({ screen: 'medication', pendingProductDraft: draft }),
  takePendingVademecumNregistro: () => {
    const value = get().pendingVademecumNregistro;
    set({ pendingVademecumNregistro: null });
    return value;
  },
  takePendingProductDraft: () => {
    const value = get().pendingProductDraft;
    set({ pendingProductDraft: null });
    return value;
  },
  activeTab: () => {
    const { screen } = get();
    if (screen === 'today') return 'today';
    if (screen === 'medication' || screen === 'schedules') return 'medication';
    if (screen === 'vademecum') return 'vademecum';
    if (screen === 'history') return 'history';
    return 'settings';
  },
  openTab: (tab) => set({ screen: TAB_SCREEN[tab] }),
}));