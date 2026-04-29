import { api, type ApiResponse } from '../api';

export type NotificationSettingsData = {
  isPushEnabled: boolean;
};

export async function getNotificationSettings(): Promise<NotificationSettingsData> {
  const response = await api.get<ApiResponse<NotificationSettingsData>>(
    '/users/me/notifications',
  );
  return response.data.data;
}
