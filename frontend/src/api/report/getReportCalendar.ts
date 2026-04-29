import { api, type ApiResponse } from '../api';
import type { ReportCalendar } from '../../types/report';

export async function getReportCalendar({
  profileId,
  year,
  month,
}: {
  profileId: number;
  year: number;
  month: number;
}): Promise<ReportCalendar> {
  const response = await api.get<ApiResponse<ReportCalendar>>(
    `/profiles/${profileId}/reports`,
    {
      params: { year, month },
    },
  );

  return response.data.data;
}
