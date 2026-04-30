import { useQuery } from '@tanstack/react-query';
import { getDailyReports } from '../../api/report/getDailyReports';

type UseDailyReportsParams = {
  profileId: number;
  date: string;
};

export function useDailyReports({ profileId, date }: UseDailyReportsParams) {
  return useQuery({
    queryKey: ['dailyReports', profileId, date],
    queryFn: () =>
      getDailyReports({
        profileId,
        date,
      }),
    enabled: Boolean(profileId && date),
  });
}
