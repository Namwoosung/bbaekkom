import { api, type ApiResponse } from '../api';
import type { UpdatePinPayload } from '../../types/mypage';

export async function updateMyPagePin(
  payload: UpdatePinPayload,
): Promise<null> {
  const response = await api.patch<ApiResponse<null>>(
    '/users/me/pin',
    payload,
  );

  return response.data.data;
}
