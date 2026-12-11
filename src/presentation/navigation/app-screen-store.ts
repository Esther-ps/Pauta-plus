import { create } from 'zustand';
import type { MedicineBoxProductDraft } from '../../application/scan/medicine-box-label-view.js';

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
  pendingVademecumNregistro: string | null;
  pendingProductDraft: MedicineBoxProductDraft | null;
  setScreen: (screen: AppScreen) => void;
  openPrivacy: () => void;
  openPrivacyInfo: () => void;
  openHome: () => void;
  openIntakes: () => void;
  openProducts: () => void;
  openVademecum: () => void;
  openSchedules: () => void;
  openSettings: () => void;
  openVademecumWithNregistro: (nregistro: string) => void;
  openProductsWithDraft: (draft: MedicineBoxProductDraft) => void;
  takePendingVademecumNregistro: () => string | null;
  takePendingProductDraft: () => MedicineBoxProductDraft | null;
};

export const useAppScreenStore = create<AppScreenState>((set, get) => ({
  screen: 'privacy',
  pendingVademecumNregistro: null,
  pendingProductDraft: null,
  setScreen: (screen) => set({ screen }),
  openPrivacy: () => set({ screen: 'privacy' }),
  openPrivacyInfo: () => set({ screen: 'privacy-info' }),
  openHome: () => set({ screen: 'home' }),
  openIntakes: () => set({ screen: 'intakes' }),
  openProducts: () => set({ screen: 'products' }),
  openVademecum: () => set({ screen: 'vademecum' }),
  openSchedules: () => set({ screen: 'schedules' }),
  openSettings: () => set({ screen: 'settings' }),
  openVademecumWithNregistro: (nregistro) =>
    set({ screen: 'vademecum', pendingVademecumNregistro: nregistro }),
  openProductsWithDraft: (draft) => set({ screen: 'products', pendingProductDraft: draft }),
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
}));
