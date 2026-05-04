import { api, type ApiResponse } from '../api';
import type { DailyReports, GetDailyReportsParams } from '../../types/report';

export async function getDailyReports({
  profileId,
  date,
}: GetDailyReportsParams): Promise<DailyReports> {
  const response = await api.get<ApiResponse<DailyReports>>(
    `/profiles/${profileId}/reports/daily`,
    {
      params: { date },
    },
  );

  return response.data.data;
}
