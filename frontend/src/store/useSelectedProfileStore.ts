import { create } from 'zustand';
import type { SelectedProfileState } from '../types/profile';

export const useSelectedProfileStore = create<SelectedProfileState>((set) => ({
  selectedProfileId: null,
  setSelectedProfileId: (profileId) => set({ selectedProfileId: profileId }),
  clearSelectedProfileId: () => set({ selectedProfileId: null }),
}));
