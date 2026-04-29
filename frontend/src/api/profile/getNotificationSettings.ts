import { api, type ApiResponse } from '../api';

export type NotificationSettingsData = {
  isPushEnabled: boolean;
};

export async function getNotificationSettings(): Promise<NotificationSettingsData> {
  const response = await api.get<ApiResponse<NotificationSettingsData>>(
    '/users/me/notifications',
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || '알림 설정을 조회하지 못했습니다.');
  }

  return json.data;
}
