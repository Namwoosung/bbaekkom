import { useMutation, useQueryClient } from '@tanstack/react-query';
import { withdrawMyPageAccount } from '../../api/mypage/withdrawAccount';
import { clearRefreshToken } from '../../services/authTokenStorage';
import { useAuthStore } from '../../store/useAuthStore';
import { useSelectedProfileStore } from '../../store/useSelectedProfileStore';

export function useWithdrawAccount() {
  const queryClient = useQueryClient();
  const clearAccessToken = useAuthStore((state) => state.clearAccessToken);
  const clearSelectedProfileId = useSelectedProfileStore(
    (state) => state.clearSelectedProfileId,
  );

  return useMutation({
    mutationFn: withdrawMyPageAccount,
    onSuccess: async () => {
      clearAccessToken();
      clearSelectedProfileId();
      queryClient.clear();
      await clearRefreshToken();
    },
  });
}
