import { create } from 'zustand';

type CaptureGuideModalState = {
  isOpen: boolean;
  close: () => void;
  open: () => void;
};

export const useCaptureGuideModalStore = create<CaptureGuideModalState>(
  (set) => ({
    isOpen: false,
    close: () => set({ isOpen: false }),
    open: () => set({ isOpen: true }),
  }),
);
