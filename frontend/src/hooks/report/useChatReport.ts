import { useQuery } from '@tanstack/react-query';
import { getChatReport } from '../../api/report/getChatReport';

type UseChatReportParams = {
  profileId: number;
  chatSessionId: string;
};

export function useChatReport({
  profileId,
  chatSessionId,
}: UseChatReportParams) {
  return useQuery({
    queryKey: ['chatReport', profileId, chatSessionId],
    queryFn: () =>
      getChatReport({
        profileId,
        chatSessionId,
      }),
    enabled: Boolean(profileId && chatSessionId),
  });
}
