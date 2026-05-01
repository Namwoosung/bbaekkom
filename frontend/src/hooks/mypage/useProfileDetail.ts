import { useQuery } from '@tanstack/react-query';
import { getMyPageProfile } from '../../api/mypage/getProfile';

export function useProfileDetail(profileId: number | null) {
  return useQuery({
    queryKey: ['mypage', 'profile', profileId],
    queryFn: () => getMyPageProfile(Number(profileId)),
    enabled: profileId !== null,
  });
}
