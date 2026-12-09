import { create } from 'zustand';

export type ProbeUiStatus = 'idle' | 'scheduled' | 'cancelled' | 'failed';

type ProbeUiState = {
  status: ProbeUiStatus;
  errorCode: string | null;
  setScheduled: () => void;
  setCancelled: () => void;
  setFailed: (code: string) => void;
  reset: () => void;
};

export const useProbeUiStore = create<ProbeUiState>((set) => ({
  status: 'idle',
  errorCode: null,
  setScheduled: () => set({ status: 'scheduled', errorCode: null }),
  setCancelled: () => set({ status: 'cancelled', errorCode: null }),
  setFailed: (code) => set({ status: 'failed', errorCode: code }),
  reset: () => set({ status: 'idle', errorCode: null }),
}));