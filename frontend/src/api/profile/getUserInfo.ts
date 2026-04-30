import { api, type ApiResponse } from '../api';
import type { UserInfoData } from '../../types/profile';

export async function getUserInfo(): Promise<UserInfoData> {
  const response = await api.get<ApiResponse<UserInfoData>>('/users/me');
  return response.data.data;
}
