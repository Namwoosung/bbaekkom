import { create } from 'zustand';

type AuthState = {
  accessToken: string | null;
  authResetVersion: number;
  setAccessToken: (accessToken: string) => void;
  clearAccessToken: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  authResetVersion: 0,
  setAccessToken: (accessToken) => set({ accessToken }),
  clearAccessToken: () =>
    set((state) => ({
      accessToken: null,
      authResetVersion: state.authResetVersion + 1,
    })),
}));
