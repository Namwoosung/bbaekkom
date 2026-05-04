import type { Asset } from 'react-native-image-picker';
import { create } from 'zustand';
import type { CreateCharacterResult, ObjectCandidate } from '../types/character';

type ObjectPhotoState = {
  candidate: ObjectCandidate | null;
  createdCharacter: CreateCharacterResult | null;
  selectedImage: Asset | null;
  clearCandidate: () => void;
  clearCreatedCharacter: () => void;
  clearSelectedImage: () => void;
  setCandidate: (candidate: ObjectCandidate | null) => void;
  setCreatedCharacter: (character: CreateCharacterResult | null) => void;
  setSelectedImage: (image: Asset) => void;
};

export const useObjectPhotoStore = create<ObjectPhotoState>((set) => ({
  candidate: null,
  createdCharacter: null,
  selectedImage: null,
  clearCandidate: () => set({ candidate: null }),
  clearCreatedCharacter: () => set({ createdCharacter: null }),
  clearSelectedImage: () =>
    set({ candidate: null, createdCharacter: null, selectedImage: null }),
  setCandidate: (candidate) => set({ candidate }),
  setCreatedCharacter: (createdCharacter) => set({ createdCharacter }),
  setSelectedImage: (selectedImage) =>
    set({ candidate: null, createdCharacter: null, selectedImage }),
}));
