import { queryClient } from '../app/queryClient';
import { useAuthStore } from '../store/useAuthStore';
import { useSelectedProfileStore } from '../store/useSelectedProfileStore';
import { clearRefreshToken } from './authTokenStorage';
import { clearSocialProviderSessions } from './socialSession';

type ClearAuthSessionOptions = {
  clearSocialSession?: boolean;
};

export async function clearAuthSession({
  clearSocialSession = false,
}: ClearAuthSessionOptions = {}) {
  useAuthStore.getState().clearAccessToken();
  useSelectedProfileStore.getState().clearSelectedProfileId();
  queryClient.clear();
  await clearRefreshToken();

  if (clearSocialSession) {
    await clearSocialProviderSessions();
  }
}
