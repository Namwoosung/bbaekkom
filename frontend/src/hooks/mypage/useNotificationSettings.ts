import { useQuery } from '@tanstack/react-query';
import { getMyPageNotificationSettings } from '../../api/mypage/getNotificationSettings';

export function useNotificationSettings() {
  return useQuery({
    queryKey: ['mypage', 'notificationSettings'],
    queryFn: getMyPageNotificationSettings,
  });
}
