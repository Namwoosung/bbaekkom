import { api, type ApiResponse } from '../api';

export type TogglePushNotificationData = {
  isPushEnabled: boolean;
};

export async function togglePushNotification(): Promise<TogglePushNotificationData> {
  const response = await api.post<ApiResponse<TogglePushNotificationData>>(
    '/users/me/notifications/push/toggle',
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || '푸시 알림 설정을 변경하지 못했습니다.');
  }

  return json.data;
}
