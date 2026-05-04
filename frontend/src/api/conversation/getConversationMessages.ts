import { api, type ApiResponse } from '../api';
import type {
  ConversationMessagesPage,
  GetConversationMessagesParams,
} from '../../types/conversation';

export async function getConversationMessages({
  accessToken,
  chatSessionId,
  cursor,
  profileId,
  size = 20,
}: GetConversationMessagesParams): Promise<ConversationMessagesPage> {
  const response = await api.get<ApiResponse<ConversationMessagesPage>>(
    `/profiles/${profileId}/chats/${chatSessionId}/messages`,
    {
      accessToken: accessToken ?? undefined,
      params: {
        ...(cursor ? { cursor } : {}),
        size,
      },
    },
  );

  return response.data.data;
}
