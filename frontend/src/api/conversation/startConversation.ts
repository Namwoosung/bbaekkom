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
  const json = response.data;

  if (json.status !== 201) {
    throw new Error(json.message || '대화 세션을 생성하지 못했습니다.');
  }

  return json.data;
}
