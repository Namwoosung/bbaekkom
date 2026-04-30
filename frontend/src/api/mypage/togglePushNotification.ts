import { api, type ApiResponse } from '../api';
import type { ToggleMyPagePushNotificationData } from '../../types/mypage';

export async function toggleMyPagePushNotification(): Promise<ToggleMyPagePushNotificationData> {
  const response = await api.post<ApiResponse<ToggleMyPagePushNotificationData>>(
    '/users/me/notifications/push/toggle',
  );

  return response.data.data;
}
