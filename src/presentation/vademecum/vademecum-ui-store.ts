import { create } from 'zustand';

type VademecumUiState = {
  operationInFlight: boolean;
  operationGeneration: number;
  beginOperation: () => number | null;
  endOperation: (generation: number) => void;
};

export const useVademecumUiStore = create<VademecumUiState>((set, get) => ({
  operationInFlight: false,
  operationGeneration: 0,
  beginOperation: () => {
    if (get().operationInFlight) {
      return null;
    }
    const generation = get().operationGeneration + 1;
    set({ operationInFlight: true, operationGeneration: generation });
    return generation;
  },
  endOperation: (generation) => {
    if (generation !== get().operationGeneration) {
      return;
    }
    set({ operationInFlight: false });
  },
}));