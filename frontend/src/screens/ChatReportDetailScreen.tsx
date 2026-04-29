import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getChatReport } from '../api/report/getChatReport';
import { DEFAULT_PROFILE_ID } from './mypage/mocks/profile';
import CupAvatar from './report/components/CupAvatar';
import { MOCK_CHAT_REPORT } from './report/mocks/report';

type ChatReportDetailScreenProps = {
  chatSessionId: string | null;
  onBack: () => void;
};

function ChatReportDetailScreen({
  chatSessionId,
  onBack,
}: ChatReportDetailScreenProps) {
  const targetChatSessionId = chatSessionId ?? MOCK_CHAT_REPORT.chatSessionId;
  const chatQuery = useQuery({
    queryKey: ['chatReport', DEFAULT_PROFILE_ID, targetChatSessionId],
    queryFn: () =>
      getChatReport({
        profileId: DEFAULT_PROFILE_ID,
        chatSessionId: targetChatSessionId,
      }),
  });
  const report = chatQuery.data ?? {
    ...MOCK_CHAT_REPORT,
    chatSessionId: targetChatSessionId,
  };

  return (
    <View className="flex-1 bg-background-yellow">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-6 pb-8 pt-5">
          <View className="flex-row items-center">
            <Pressable
              accessibilityLabel="뒤로 가기"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-full bg-black"
              onPress={onBack}
            >
              <Text className="font-extrabold text-xl text-white">‹</Text>
            </Pressable>
            <Text className="ml-3 font-extrabold text-2xl text-black">
              대화 리포트
            </Text>
          </View>

          <View className="mt-8 items-center">
            {report.character.characterImageUrl ? (
              <Image
                className="h-44 w-44 rounded-full bg-white"
                source={{ uri: report.character.characterImageUrl }}
              />
            ) : (
              <CupAvatar size={176} />
            )}
            <Text className="mt-4 font-extrabold text-2xl text-black">
              {report.character.characterName}
            </Text>
            <Text className="mt-1 font-bold text-base text-black">
              대화 시간{' '}
              {formatSeconds(report.chatSession.actualDurationSeconds)}
            </Text>
          </View>

          <View className="mt-8 rounded-t-[32px] bg-white px-5 py-6">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-background-gray">
                  <Text className="font-extrabold text-base text-black">
                    요
                  </Text>
                </View>
                <Text className="ml-3 font-extrabold text-xl text-black">
                  대화 요약
                </Text>
              </View>
              <Text className="font-extrabold text-2xl text-black/30">›</Text>
            </View>
            <View className="mt-5 rounded-2xl border border-black/10 bg-white px-4 py-5">
              <Text className="font-regular text-base leading-7 text-black/70">
                {report.summary.conversationSummary}
              </Text>
            </View>

            <View className="mt-7 flex-row items-center">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-background-gray">
                <Text className="font-extrabold text-base text-black">시</Text>
              </View>
              <Text className="ml-3 font-extrabold text-xl text-black">
                대화 상세 내역
              </Text>
            </View>
            <View className="mt-4 rounded-2xl bg-background-base px-4 py-4">
              <Text className="font-bold text-sm leading-6 text-black/50">
                시작 {formatDateTime(report.chatSession.startedAt)}
                {'\n'}종료 {formatDateTime(report.chatSession.endedAt)}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function formatSeconds(seconds: number) {
  return `${Math.max(1, Math.round(seconds / 60))}분`;
}

function formatDateTime(value: string) {
  const date = new Date(value);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');

  return `${month}월 ${day}일 ${hour}:${minute}`;
}

export default ChatReportDetailScreen;
