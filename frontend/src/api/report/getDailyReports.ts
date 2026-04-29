import { api, type ApiResponse } from '../api';
import type { DailyReports } from '../../types/report';

export async function getDailyReports({
  profileId,
  date,
  accessToken,
}: {
  profileId: number;
  date: string;
  accessToken?: string;
}): Promise<DailyReports> {
  const response = await api.get<ApiResponse<DailyReports>>(
    `/profiles/${profileId}/reports/daily`,
    {
      accessToken,
      params: { date },
    },
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch daily reports');
  }

  return json.data;
}
