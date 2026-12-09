import { create } from 'zustand';

export type ProbeUiStatus = 'idle' | 'scheduled' | 'cancelled' | 'failed';

type ProbeUiState = {
  status: ProbeUiStatus;
  errorCode: string | null;
  actionInFlight: boolean;
  operationGeneration: number;
  setScheduled: (generation: number) => void;
  setCancelled: (generation: number) => void;
  setFailed: (generation: number, code: string) => void;
  reset: () => void;
  beginOperation: () => number | null;
  endOperation: (generation: number) => void;
};

export const useProbeUiStore = create<ProbeUiState>((set, get) => ({
  status: 'idle',
  errorCode: null,
  actionInFlight: false,
  operationGeneration: 0,
  setScheduled: (generation) => {
    if (generation !== get().operationGeneration) {
      return;
    }
    set({ status: 'scheduled', errorCode: null });
  },
  setCancelled: (generation) => {
    if (generation !== get().operationGeneration) {
      return;
    }
    set({ status: 'cancelled', errorCode: null });
  },
  setFailed: (generation, code) => {
    if (generation !== get().operationGeneration) {
      return;
    }
    set({ status: 'failed', errorCode: code });
  },
  reset: () =>
    set({
      status: 'idle',
      errorCode: null,
      actionInFlight: false,
      operationGeneration: 0,
    }),
  beginOperation: () => {
    if (get().actionInFlight) {
      return null;
    }
    const generation = get().operationGeneration + 1;
    set({ actionInFlight: true, operationGeneration: generation });
    return generation;
  },
  endOperation: (generation) => {
    if (generation !== get().operationGeneration) {
      return;
    }
    set({ actionInFlight: false });
  },
}));