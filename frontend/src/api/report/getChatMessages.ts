import { api, type ApiResponse } from '../api';
import type {
  ChatMessagesResponse,
  GetChatMessagesParams,
} from '../../types/report';

export async function getChatMessages({
  profileId,
  chatSessionId,
  cursor,
  size = 20,
}: GetChatMessagesParams): Promise<ChatMessagesResponse> {
  const response = await api.get<ApiResponse<ChatMessagesResponse>>(
    `/profiles/${profileId}/chats/${chatSessionId}/messages`,
    {
      params: { cursor, size },
    },
  );

  return response.data.data;
}
