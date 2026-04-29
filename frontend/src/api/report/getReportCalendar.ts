import { api, type ApiResponse } from '../api';
import type { ReportCalendar } from '../../types/report';

export async function getReportCalendar({
  profileId,
  year,
  month,
  accessToken,
}: {
  profileId: number;
  year: number;
  month: number;
  accessToken?: string;
}): Promise<ReportCalendar> {
  const response = await api.get<ApiResponse<ReportCalendar>>(
    `/profiles/${profileId}/reports`,
    {
      accessToken,
      params: { year, month },
    },
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch report calendar');
  }

  return json.data;
}
