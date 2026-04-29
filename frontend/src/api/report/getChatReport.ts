import { api, type ApiResponse } from '../api';
import type { ChatReportDetail } from '../../types/report';

export async function getChatReport({
  profileId,
  chatSessionId,
  accessToken,
}: {
  profileId: number;
  chatSessionId: string;
  accessToken?: string;
}): Promise<ChatReportDetail> {
  const response = await api.get<ApiResponse<ChatReportDetail>>(
    `/profiles/${profileId}/chats/${chatSessionId}/report`,
    { accessToken },
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch chat report');
  }

  return json.data;
}
