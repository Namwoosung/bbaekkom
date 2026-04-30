import { api, type ApiResponse } from '../api';
import type { LogoutResult } from '../../types/mypage';

export async function logout(): Promise<LogoutResult> {
  const response = await api.delete<ApiResponse<LogoutResult>>('/auth/logout');

  return response.data.data;
}
