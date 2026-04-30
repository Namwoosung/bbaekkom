import { create } from 'zustand';

type SelectedProfileState = {
  selectedProfileId: number | null;
  setSelectedProfileId: (profileId: number) => void;
  clearSelectedProfileId: () => void;
};

export const useSelectedProfileStore = create<SelectedProfileState>((set) => ({
  selectedProfileId: null,
  setSelectedProfileId: (profileId) => set({ selectedProfileId: profileId }),
  clearSelectedProfileId: () => set({ selectedProfileId: null }),
}));
