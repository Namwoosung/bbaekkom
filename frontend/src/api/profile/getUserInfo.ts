import { api, type ApiResponse } from '../api';

export type UserInfoData = {
  email: string;
  provider: string;
  isPushEnabled: boolean;
  hasPin: boolean;
};

export async function getUserInfo(): Promise<UserInfoData> {
  const response = await api.get<ApiResponse<UserInfoData>>('/users/me');
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to load user info');
  }

  return json.data;
}
