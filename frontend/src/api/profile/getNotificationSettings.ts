import { api, type ApiResponse } from '../api';
import type { NotificationSettingsData } from '../../types/profile';

export async function getNotificationSettings(): Promise<NotificationSettingsData> {
  const response = await api.get<ApiResponse<NotificationSettingsData>>(
    '/users/me/notifications',
  );
  return response.data.data;
}
