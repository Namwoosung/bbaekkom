import { useQuery } from '@tanstack/react-query';
import { getReportCalendar } from '../../api/report/getReportCalendar';

type UseReportCalendarParams = {
  profileId: number;
  year: number;
  month: number;
};

export function useReportCalendar({
  profileId,
  year,
  month,
}: UseReportCalendarParams) {
  return useQuery({
    queryKey: ['reportCalendar', profileId, year, month],
    queryFn: () =>
      getReportCalendar({
        profileId,
        year,
        month,
      }),
    enabled: Boolean(profileId && year && month),
  });
}
