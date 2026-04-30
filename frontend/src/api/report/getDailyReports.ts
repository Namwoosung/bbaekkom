import { api, type ApiResponse } from '../api';
import type { DailyReports } from '../../types/report';

export async function getDailyReports({
  profileId,
  date,
}: {
  profileId: number;
  date: string;
}): Promise<DailyReports> {
  const response = await api.get<ApiResponse<DailyReports>>(
    `/profiles/${profileId}/reports/daily`,
    {
      params: { date },
    },
  );

  return response.data.data;
}
