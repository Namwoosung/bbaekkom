import type { Asset } from 'react-native-image-picker';
import { create } from 'zustand';

type ObjectPhotoState = {
  selectedImage: Asset | null;
  clearSelectedImage: () => void;
  setSelectedImage: (image: Asset) => void;
};

export const useObjectPhotoStore = create<ObjectPhotoState>((set) => ({
  selectedImage: null,
  clearSelectedImage: () => set({ selectedImage: null }),
  setSelectedImage: (selectedImage) => set({ selectedImage }),
}));
