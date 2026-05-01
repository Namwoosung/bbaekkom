import { api, type ApiResponse } from '../api';
import type {
  EndConversationParams,
  EndConversationResponse,
} from '../../types/conversation';

export async function endConversation({
  profileId,
  chatSessionId,
  accessToken,
}: EndConversationParams): Promise<EndConversationResponse> {
  const response = await api.patch<ApiResponse<EndConversationResponse>>(
    `/profiles/${profileId}/chats/${chatSessionId}`,
    undefined,
    { accessToken: accessToken ?? undefined },
  );

  return response.data.data;
}
