import { useMemo } from 'react';
import { FlatList, Text, View } from 'react-native';
import DetailHeader from '../../components/common/DetailHeader';
import ReportStateCard from '../../components/report/ReportStateCard';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { useChatMessages } from '../../hooks/report/useChatMessages';
import { getReportErrorMessage } from '../../utils/report/getReportErrorMessage';
import type { ChatMessage } from '../../types/report';

type ChatDetailScreenProps = {
  chatSessionId: string | null;
  onBack: () => void;
};

function ChatDetailScreen({ chatSessionId, onBack }: ChatDetailScreenProps) {
  const selectedProfileQuery = useSelectedProfile();
  const profileId = selectedProfileQuery.selectedProfileId;
  const messagesQuery = useChatMessages({
    profileId: profileId ?? 0,
    chatSessionId,
  });

  const messages = useMemo(() => {
    const apiMessages =
      messagesQuery.data?.pages.flatMap((page) => page.messages ?? []) ?? [];

    return apiMessages.slice().reverse();
  }, [messagesQuery.data]);

  const renderItem = ({ item }: { item: ChatMessage }) => {
    const isUser = item.senderType === 'USER';

    return (
      <View
        className={`mb-4 max-w-[80%] rounded-3xl px-5 py-4 shadow-sm ${
          isUser
            ? 'self-end rounded-tr-sm bg-primary'
            : 'self-start rounded-tl-sm bg-white'
        }`}
      >
        <Text className="font-regular text-base leading-7 text-black">
          {item.content}
        </Text>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-background-base">
      <DetailHeader title="대화 내역" onBack={onBack} />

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
            title="대화 내역을 찾을 수 없어요"
            description="선택한 대화 정보가 올바르지 않아요."
            tone="error"
          />
        </View>
      ) : messagesQuery.isLoading ? (
        <View className="px-6 pt-6">
          <ReportStateCard
            title="대화 내역을 불러오고 있어요"
            description="아이와 캐릭터의 대화 내용을 준비하는 중이에요."
          />
        </View>
      ) : messagesQuery.isError ? (
        <View className="px-6 pt-6">
          <ReportStateCard
            title="대화 내역을 불러오지 못했어요"
            description={getReportErrorMessage(messagesQuery.error)}
            tone="error"
          />
        </View>
      ) : messages.length === 0 ? (
        <View className="px-6 pt-6">
          <ReportStateCard
            title="대화 내역이 없어요"
            description="아직 표시할 수 있는 메시지가 없어요."
          />
        </View>
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(item) => String(item.messageId)}
          renderItem={renderItem}
          className="flex-1 px-6"
          contentContainerClassName="py-6"
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (
              messagesQuery.hasNextPage &&
              !messagesQuery.isFetchingNextPage
            ) {
              messagesQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
        />
      )}
    </View>
  );
}

export default ChatDetailScreen;
