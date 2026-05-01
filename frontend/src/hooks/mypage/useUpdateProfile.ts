import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateMyPageProfile } from '../../api/mypage/updateProfile';
import type { UpdateMyPageProfileVariables } from '../../types/mypage';

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ profileId, payload }: UpdateMyPageProfileVariables) =>
      updateMyPageProfile(profileId, payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(
        ['mypage', 'profile', profile.profileId],
        profile,
      );
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({
        queryKey: ['mypage', 'profile', profile.profileId],
      });
    },
  });
}
