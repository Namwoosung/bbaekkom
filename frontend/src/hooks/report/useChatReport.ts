import { useQuery } from '@tanstack/react-query';
import { getChatReport } from '../../api/report/getChatReport';
import type { UseChatReportParams } from '../../types/report';

export function useChatReport({
  profileId,
  chatSessionId,
}: UseChatReportParams) {
  return useQuery({
    queryKey: ['chatReport', profileId, chatSessionId],
    queryFn: () =>
      getChatReport({
        profileId: profileId as number,
        chatSessionId: chatSessionId as string,
      }),
    enabled: Boolean(profileId && chatSessionId),
  });
}
