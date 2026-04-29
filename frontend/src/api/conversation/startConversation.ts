import { api, type ApiResponse } from '../api';

export interface StartConversationRequest {
  characterId: number;
  requestedTimerMinutes: number;
}

export interface StartConversationResponse {
  chatSessionId: string;
}

export async function startConversation(
  request: StartConversationRequest,
  accessToken?: string,
): Promise<StartConversationResponse> {
  const response = await api.post<ApiResponse<StartConversationResponse>>(
    '/chats',
    request,
    { accessToken },
  );
  return response.data.data;
}
