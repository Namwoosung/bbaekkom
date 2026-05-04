import { api, type ApiResponse } from '../api';
import type {
  GetReportCalendarParams,
  ReportCalendar,
} from '../../types/report';

export async function getReportCalendar({
  profileId,
  year,
  month,
}: GetReportCalendarParams): Promise<ReportCalendar> {
  const response = await api.get<ApiResponse<ReportCalendar>>(
    `/profiles/${profileId}/reports`,
    {
      params: { year, month },
    },
  );

  return response.data.data;
}
