import { useMutation } from '@tanstack/react-query';
import { updateMyPagePin } from '../../api/mypage/updatePin';
import type { UpdatePinVariables } from '../../types/mypage';

export function useUpdatePin() {
  return useMutation({
    mutationFn: async ({ nextPin }: UpdatePinVariables) => {
      await updateMyPagePin({ pin: nextPin });
    },
  });
}
