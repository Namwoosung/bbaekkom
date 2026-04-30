import { useMutation } from '@tanstack/react-query';
import { verifyMyPagePin } from '../../api/mypage/verifyPin';
import type { VerifyPinPayload } from '../../types/mypage';

export function useVerifyPin() {
  return useMutation({
    mutationFn: (payload: VerifyPinPayload) => verifyMyPagePin(payload),
  });
}
