import { api, type ApiResponse } from '../api';
import type { WeeklyReportDetail } from '../../types/report';

export async function getWeeklyReport({
  profileId,
  reportId,
}: {
  profileId: number;
  reportId: number;
}): Promise<WeeklyReportDetail> {
  const response = await api.get<ApiResponse<WeeklyReportDetail>>(
    `/profiles/${profileId}/reports/${reportId}`,
  );

  return response.data.data;
}
