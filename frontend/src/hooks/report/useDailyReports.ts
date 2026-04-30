import { useQuery } from '@tanstack/react-query';
import { getDailyReports } from '../../api/report/getDailyReports';

type UseDailyReportsParams = {
  profileId: number | null;
  date: string;
};

export function useDailyReports({ profileId, date }: UseDailyReportsParams) {
  return useQuery({
    queryKey: ['dailyReports', profileId, date],
    queryFn: () =>
      getDailyReports({
        profileId: profileId as number,
        date,
      }),
    enabled: Boolean(profileId && date),
  });
}
