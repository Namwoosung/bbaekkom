import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import DetailHeader from '../../components/common/DetailHeader';
import CupAvatar from '../../components/report/CupAvatar';
import ReportStateCard from '../../components/report/ReportStateCard';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { useChatReport } from '../../hooks/report/useChatReport';
import { getReportErrorMessage } from '../../utils/report/getReportErrorMessage';
import type { ChatReportDetail } from '../../types/report';

type ChatReportDetailScreenProps = {
  chatSessionId: string | null;
  onBack: () => void;
  onChatDetailPress: (chatSessionId: string) => void;
};

function PieChartIcon() {
  return (
    <Svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="black"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    >
      <Path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <Path d="M22 12A10 10 0 0 0 12 2v10z" />
    </Svg>
  );
}

function HeadphonesIcon() {
  return (
    <Svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="black"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    >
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
  const selectedProfileQuery = useSelectedProfile();
  const profileId = selectedProfileQuery.selectedProfileId;
  const targetChatSessionId = chatSessionId ?? '';
  const chatQuery = useChatReport({
    profileId: profileId ?? 0,
    chatSessionId: targetChatSessionId,
  });
  const report = normalizeChatReport(chatQuery.data, targetChatSessionId);

  return (
    <View className="flex-1 bg-background-yellow">
      <DetailHeader title="대화 리포트" onBack={onBack} theme="transparent" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow"
        showsVerticalScrollIndicator={false}
      >
        {selectedProfileQuery.isLoading ? (
          <View className="px-6 pt-6">
            <ReportStateCard
              title="프로필 정보를 확인하고 있어요"
              description="선택된 자녀 프로필을 불러오는 중이에요."
            />
          </View>
        ) : selectedProfileQuery.isError ? (
          <View className="px-6 pt-6">
            <ReportStateCard
              title="프로필을 불러오지 못했어요"
              description={getReportErrorMessage(selectedProfileQuery.error)}
              tone="error"
            />
          </View>
        ) : !profileId ? (
          <View className="px-6 pt-6">
            <ReportStateCard
              title="선택된 프로필이 없어요"
              description="자녀 프로필을 먼저 선택한 뒤 리포트를 확인해 주세요."
              tone="error"
            />
          </View>
        ) : !chatSessionId ? (
          <View className="px-6 pt-6">
            <ReportStateCard
              title="대화 리포트를 찾을 수 없어요"
              description="선택한 대화 정보가 올바르지 않아요."
              tone="error"
            />
          </View>
        ) : chatQuery.isLoading ? (
          <View className="px-6 pt-6">
            <ReportStateCard
              title="대화 리포트를 불러오고 있어요"
              description="대화 요약 정보를 준비하는 중이에요."
            />
          </View>
        ) : chatQuery.isError ? (
          <View className="px-6 pt-6">
            <ReportStateCard
              title="대화 리포트를 불러오지 못했어요"
              description={getReportErrorMessage(chatQuery.error)}
              tone="error"
            />
          </View>
        ) : report ? (
          <>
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
                  {report.character.characterName || '이름 없음'}
                </Text>
                <Text className="mt-1 font-medium text-base text-black/80">
                  대화 시간{' '}
                  {formatSeconds(report.chatSession.actualDurationSeconds)}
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
                  {report.summary.conversationSummary ||
                    '대화 요약 정보가 아직 없어요.'}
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
          </>
        ) : (
          <View className="px-6 pt-6">
            <ReportStateCard
              title="대화 리포트가 없어요"
              description="해당 대화의 리포트가 아직 생성되지 않았어요."
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function normalizeChatReport(
  report: ChatReportDetail | null | undefined,
  chatSessionId: string,
): ChatReportDetail | null {
  if (!report) {
    return null;
  }

  return {
    ...report,
    chatSessionId: report.chatSessionId ?? chatSessionId,
    character: {
      ...report.character,
      characterId: report.character?.characterId ?? 0,
      characterName: report.character?.characterName ?? '',
      characterImageUrl: report.character?.characterImageUrl ?? '',
    },
    chatSession: {
      ...report.chatSession,
      actualDurationSeconds: report.chatSession?.actualDurationSeconds ?? 0,
      startedAt: report.chatSession?.startedAt ?? '',
      endedAt: report.chatSession?.endedAt ?? '',
    },
    summary: {
      ...report.summary,
      conversationSummary: report.summary?.conversationSummary ?? '',
    },
  };
}

function formatSeconds(seconds: number | null | undefined) {
  return `${Math.max(1, Math.round((seconds ?? 0) / 60))}분`;
}

export default ChatReportDetailScreen;
