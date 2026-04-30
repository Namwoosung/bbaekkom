import { useMemo } from 'react';
import { FlatList, Text, View } from 'react-native';
import DetailHeader from '../../components/common/DetailHeader';
import ReportStateCard from '../../components/report/ReportStateCard';
import { useChatMessages } from '../../hooks/report/useChatMessages';
import { DEFAULT_PROFILE_ID } from '../../mocks/profile';
import { getReportErrorMessage } from '../../utils/report/getReportErrorMessage';
import type { ChatMessage } from '../../types/report';

type ChatDetailScreenProps = {
  chatSessionId: string | null;
  onBack: () => void;
};

function ChatDetailScreen({ chatSessionId, onBack }: ChatDetailScreenProps) {
  const messagesQuery = useChatMessages({
    profileId: DEFAULT_PROFILE_ID,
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

      {!chatSessionId ? (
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
