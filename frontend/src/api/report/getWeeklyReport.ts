import { api, type ApiResponse } from '../api';
import type { WeeklyReportDetail } from '../../types/report';

export async function getWeeklyReport({
  profileId,
  reportId,
  accessToken,
}: {
  profileId: number;
  reportId: number;
  accessToken?: string;
}): Promise<WeeklyReportDetail> {
  const response = await api.get<ApiResponse<WeeklyReportDetail>>(
    `/profiles/${profileId}/reports/${reportId}`,
    { accessToken },
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch weekly report');
  }

  return json.data;
}
