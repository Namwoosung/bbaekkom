import { api } from '../api';

export type ChatMessage = {
  messageId: number;
  senderType: 'USER' | 'SYSTEM';
  content: string;
  isInterrupted: boolean | null;
  createdAt: string;
};

export type GetChatMessagesResponse = {
  chatSessionId: string;
  messages: ChatMessage[];
  hasNext: boolean;
  nextCursor: number | null;
};

export const getChatMessages = async ({
  profileId,
  chatSessionId,
  cursor,
  size = 20,
}: {
  profileId: number;
  chatSessionId: string;
  cursor?: number;
  size?: number;
}): Promise<GetChatMessagesResponse> => {
  const res = await api.get<{ data: GetChatMessagesResponse }>(
    `/profiles/${profileId}/chats/${chatSessionId}/messages`,
    {
      params: { cursor, size },
    }
  );

  return res.data.data;
};
