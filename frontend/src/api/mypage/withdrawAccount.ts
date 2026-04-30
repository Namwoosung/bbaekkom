import { api, type ApiResponse } from '../api';
import type { WithdrawAccountResult } from '../../types/mypage';

export async function withdrawMyPageAccount(): Promise<WithdrawAccountResult> {
  const response = await api.delete<ApiResponse<WithdrawAccountResult>>(
    '/users/me',
  );

  return response.data.data;
}
