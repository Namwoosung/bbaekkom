import { api, type ApiResponse } from '../api';

export type UserInfoData = {
  email: string;
  provider: string;
  isPushEnabled: boolean;
  hasPin: boolean;
};

export async function getUserInfo(): Promise<UserInfoData> {
  const response = await api.get<ApiResponse<UserInfoData>>('/users/me');
  return response.data.data;
}
