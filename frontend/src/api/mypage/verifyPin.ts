import { api, type ApiResponse } from '../api';
import type { VerifyPinPayload } from '../../types/mypage';

export async function verifyMyPagePin(
  payload: VerifyPinPayload,
): Promise<null> {
  const response = await api.post<ApiResponse<null>>(
    '/users/me/pin/verify',
    payload,
  );

  return response.data.data;
}
