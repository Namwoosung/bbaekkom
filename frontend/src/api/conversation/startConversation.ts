import { api, type ApiResponse } from '../api';

export interface StartConversationRequest {
  characterId: number;
  requestedTimerMinutes: number;
}

export interface StartConversationResponse {
  chatSessionId: string;
}

export async function startConversation(
  profileId: number,
  request: StartConversationRequest,
  accessToken?: string,
): Promise<StartConversationResponse> {
  const response = await api.post<ApiResponse<StartConversationResponse>>(
    `/profiles/${profileId}/chats`,
    request,
    { accessToken },
  );
  return response.data.data;
}
