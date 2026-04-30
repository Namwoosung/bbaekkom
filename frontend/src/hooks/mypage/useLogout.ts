import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logout } from '../../api/mypage/logout';
import { clearRefreshToken } from '../../services/authTokenStorage';
import { useAuthStore } from '../../store/useAuthStore';
import { useSelectedProfileStore } from '../../store/useSelectedProfileStore';

export function useLogout() {
  const queryClient = useQueryClient();
  const clearAccessToken = useAuthStore((state) => state.clearAccessToken);
  const clearSelectedProfileId = useSelectedProfileStore(
    (state) => state.clearSelectedProfileId,
  );

  return useMutation({
    mutationFn: logout,
    onSettled: async () => {
      clearAccessToken();
      clearSelectedProfileId();
      queryClient.clear();
      await clearRefreshToken();
    },
  });
}
