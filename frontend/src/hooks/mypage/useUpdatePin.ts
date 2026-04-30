import { useMutation } from '@tanstack/react-query';
import { updateMyPagePin } from '../../api/mypage/updatePin';
import { verifyMyPagePin } from '../../api/mypage/verifyPin';
import type { UpdatePinVariables } from '../../types/mypage';

export function useUpdatePin() {
  return useMutation({
    mutationFn: async ({ currentPin, nextPin }: UpdatePinVariables) => {
      await verifyMyPagePin({ pin: currentPin });
      await updateMyPagePin({ pin: nextPin });
    },
  });
}
