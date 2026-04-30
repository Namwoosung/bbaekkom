import { useQuery } from '@tanstack/react-query';
import { getWeeklyReport } from '../../api/report/getWeeklyReport';

type UseWeeklyReportParams = {
  profileId: number;
  reportId: number;
};

export function useWeeklyReport({
  profileId,
  reportId,
}: UseWeeklyReportParams) {
  return useQuery({
    queryKey: ['weeklyReport', profileId, reportId],
    queryFn: () =>
      getWeeklyReport({
        profileId,
        reportId,
      }),
    enabled: Boolean(profileId && reportId),
  });
}
