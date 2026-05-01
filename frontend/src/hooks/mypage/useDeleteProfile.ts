import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteMyPageProfile } from '../../api/mypage/deleteProfile';
import { useSelectedProfileStore } from '../../store/useSelectedProfileStore';

export function useDeleteProfile() {
  const queryClient = useQueryClient();
  const selectedProfileId = useSelectedProfileStore(
    (state) => state.selectedProfileId,
  );
  const clearSelectedProfileId = useSelectedProfileStore(
    (state) => state.clearSelectedProfileId,
  );

  return useMutation({
    mutationFn: deleteMyPageProfile,
    onSuccess: (_result, deletedProfileId) => {
      if (selectedProfileId === deletedProfileId) {
        clearSelectedProfileId();
      }

      queryClient.invalidateQueries({ queryKey: ['profiles'] });
    },
  });
}
