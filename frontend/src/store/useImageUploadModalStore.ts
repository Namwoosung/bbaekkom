import { create } from 'zustand';

type ImageUploadModalState = {
  isOpen: boolean;
  close: () => void;
  open: () => void;
};

export const useImageUploadModalStore = create<ImageUploadModalState>(
  (set) => ({
    isOpen: false,
    close: () => set({ isOpen: false }),
    open: () => set({ isOpen: true }),
  }),
);
