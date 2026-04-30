import { api, type ApiResponse } from '../api';
import type { ChatMessagesResponse } from '../../types/report';

export async function getChatMessages({
  profileId,
  chatSessionId,
  cursor,
  size = 20,
}: {
  profileId: number;
  chatSessionId: string;
  cursor?: number;
  size?: number;
}): Promise<ChatMessagesResponse> {
  const response = await api.get<ApiResponse<ChatMessagesResponse>>(
    `/profiles/${profileId}/chats/${chatSessionId}/messages`,
    {
      params: { cursor, size },
    },
  );

  return response.data.data;
}
