import { api, type ApiResponse } from '../api';

export type TogglePushNotificationData = {
  isPushEnabled: boolean;
};

export async function togglePushNotification(): Promise<TogglePushNotificationData> {
  const response = await api.post<ApiResponse<TogglePushNotificationData>>(
    '/users/me/notifications/push/toggle',
  );
  return response.data.data;
}
