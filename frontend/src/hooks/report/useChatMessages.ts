import { useInfiniteQuery } from '@tanstack/react-query';
import { getChatMessages } from '../../api/report/getChatMessages';

type UseChatMessagesParams = {
  profileId: number | null;
  chatSessionId: string | null;
  size?: number;
};

export function useChatMessages({
  profileId,
  chatSessionId,
  size = 20,
}: UseChatMessagesParams) {
  return useInfiniteQuery({
    queryKey: ['chatMessages', profileId, chatSessionId, size],
    queryFn: ({ pageParam }) =>
      getChatMessages({
        profileId: profileId as number,
        chatSessionId: chatSessionId as string,
        cursor: pageParam ?? undefined,
        size,
      }),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasNext ? lastPage.nextCursor : undefined,
    enabled: Boolean(profileId && chatSessionId),
  });
}
