import { api, type ApiResponse } from '../api';
import type { ChatReportDetail } from '../../types/report';

export async function getChatReport({
  profileId,
  chatSessionId,
}: {
  profileId: number;
  chatSessionId: string;
}): Promise<ChatReportDetail> {
  const response = await api.get<ApiResponse<ChatReportDetail>>(
    `/profiles/${profileId}/chats/${chatSessionId}/reports`,
  );

  return response.data.data;
}
