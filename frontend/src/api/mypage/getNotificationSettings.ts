import { api, type ApiResponse } from '../api';
import type { MyPageNotificationSettingsData } from '../../types/mypage';

export async function getMyPageNotificationSettings(): Promise<MyPageNotificationSettingsData> {
  const response = await api.get<ApiResponse<MyPageNotificationSettingsData>>(
    '/users/me/notifications',
  );

  return response.data.data;
}
