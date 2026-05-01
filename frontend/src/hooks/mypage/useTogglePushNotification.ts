import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toggleMyPagePushNotification } from '../../api/mypage/togglePushNotification';
import type { NotificationSettingsData } from '../../types/profile';

export function useTogglePushNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: toggleMyPagePushNotification,
    onSuccess: (settings) => {
      queryClient.setQueryData<NotificationSettingsData>(
        ['mypage', 'notificationSettings'],
        settings,
      );
      queryClient.invalidateQueries({
        queryKey: ['mypage', 'notificationSettings'],
      });
    },
  });
}
