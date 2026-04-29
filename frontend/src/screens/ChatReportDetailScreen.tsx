import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import DetailHeader from '../components/common/DetailHeader';
import { useQuery } from '@tanstack/react-query';
import Svg, { Path } from 'react-native-svg';
import { getChatReport } from '../api/report/getChatReport';
import { DEFAULT_PROFILE_ID } from './mypage/mocks/profile';
import CupAvatar from './report/components/CupAvatar';
import { MOCK_CHAT_REPORT } from './report/mocks/report';

type ChatReportDetailScreenProps = {
  chatSessionId: string | null;
  onBack: () => void;
  onChatDetailPress: (chatSessionId: string) => void;
};

function PieChartIcon() {
  return (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <Path d="M22 12A10 10 0 0 0 12 2v10z" />
    </Svg>
  );
}

function HeadphonesIcon() {
  return (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 18v-6a9 9 0 0 1 18 0v6" />
      <Path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
    </Svg>
  );
}

function ChatReportDetailScreen({
  chatSessionId,
  onBack,
  onChatDetailPress,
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
      <DetailHeader title="대화 리포트" onBack={onBack} theme="transparent" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow"
        showsVerticalScrollIndicator={false}
      >
        <View className="px-6 pt-2">
          <View className="mt-4 items-center">
            <View className="rounded-full bg-white p-2">
              {report.character.characterImageUrl ? (
                <Image
                  className="h-44 w-44 rounded-full"
                  source={{ uri: report.character.characterImageUrl }}
                />
              ) : (
                <CupAvatar size={176} />
              )}
            </View>
            <Text className="mt-4 font-extrabold text-2xl text-black">
              {report.character.characterName}
            </Text>
            <Text className="mt-1 font-medium text-base text-black/80">
              대화 시간 {formatSeconds(report.chatSession.actualDurationSeconds)}
            </Text>
          </View>
        </View>

        <View className="mt-8 flex-1 rounded-t-[32px] bg-white px-6 py-8 shadow-sm">
          <View className="flex-row items-center">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-background-gray">
              <PieChartIcon />
            </View>
            <Text className="ml-3 font-extrabold text-xl text-black">
              대화 요약
            </Text>
          </View>

          <View className="mt-5 min-h-[160px] rounded-2xl border border-black/10 bg-white px-4 py-5">
            <Text className="font-regular text-base leading-7 text-black/70">
              {report.summary.conversationSummary}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            className="mt-8 flex-row items-center justify-between"
            onPress={() => onChatDetailPress(targetChatSessionId)}
          >
            <View className="flex-row items-center">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-background-gray">
                <HeadphonesIcon />
              </View>
              <Text className="ml-3 font-extrabold text-xl text-black">
                대화 상세 내역
              </Text>
            </View>
            <Text className="font-extrabold text-2xl text-black/30">›</Text>
          </Pressable>
          
          <View className="mt-5 pb-8" />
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
