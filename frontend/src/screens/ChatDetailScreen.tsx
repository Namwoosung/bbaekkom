import React, { useMemo } from 'react';
import { FlatList, Text, View, ActivityIndicator } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import DetailHeader from '../components/common/DetailHeader';
import { getChatMessages } from '../api/chat/getChatMessages';
import { DEFAULT_PROFILE_ID } from './mypage/mocks/profile';
import type { ChatMessage } from '../api/chat/getChatMessages';

type ChatDetailScreenProps = {
  chatSessionId: string | null;
  onBack: () => void;
};

const MOCK_MESSAGES: ChatMessage[] = [
  {
    messageId: 1,
    senderType: 'SYSTEM',
    content: '안녕! 오늘은 뭐 하고 놀까?',
    isInterrupted: false,
    createdAt: '2026-04-27T14:20:00',
  },
  {
    messageId: 2,
    senderType: 'USER',
    content: '나 오늘 유치원에서 그림 그렸어!',
    isInterrupted: false,
    createdAt: '2026-04-27T14:20:30',
  },
  {
    messageId: 3,
    senderType: 'SYSTEM',
    content: '우와, 정말? 어떤 그림 그렸는지 궁금하다! 멋진 자동차를 그렸을까, 아니면 예쁜 꽃을 그렸을까?',
    isInterrupted: false,
    createdAt: '2026-04-27T14:21:00',
  },
  {
    messageId: 4,
    senderType: 'USER',
    content: '크고 빨간 소방차 그렸어! 삐뽀삐뽀',
    isInterrupted: false,
    createdAt: '2026-04-27T14:21:40',
  },
  {
    messageId: 5,
    senderType: 'SYSTEM',
    content: '빨간 소방차! 불이 나면 용감하게 출동해서 불을 꺼주는 소방차구나. 정말 듬직하고 멋지다! 나도 그 그림 꼭 보고 싶어.',
    isInterrupted: false,
    createdAt: '2026-04-27T14:22:10',
  },
];

function ChatDetailScreen({ chatSessionId, onBack }: ChatDetailScreenProps) {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status,
  } = useInfiniteQuery({
    queryKey: ['chatMessages', DEFAULT_PROFILE_ID, chatSessionId],
    queryFn: ({ pageParam }) =>
      getChatMessages({
        profileId: DEFAULT_PROFILE_ID,
        chatSessionId: chatSessionId as string,
        cursor: pageParam ?? undefined,
      }),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: Boolean(chatSessionId),
  });

  const messages = useMemo(() => {
    // 임시 더미 데이터 반환 (역순)
    return MOCK_MESSAGES.slice().reverse();
  }, []);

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
      
      <FlatList
        inverted
        data={messages}
        keyExtractor={(item) => String(item.messageId)}
        renderItem={renderItem}
        className="flex-1 px-6"
        contentContainerClassName="py-6"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

export default ChatDetailScreen;
