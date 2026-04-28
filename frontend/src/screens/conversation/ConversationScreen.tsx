import { Pressable, Text, View } from 'react-native';
import { useConversationStore } from '../../store/useConversationStore';
import type { ScreenName } from '../../types/navigation';

type ConversationScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function ConversationScreen({ navigate }: ConversationScreenProps) {
  const chatSessionId = useConversationStore((state) => state.chatSessionId);

  return (
    <View className="flex-1 bg-background-base px-6 py-8">
      <View className="flex-1 justify-center">
        <Text className="text-center font-extrabold text-3xl text-black">
          대화가 시작됐어요
        </Text>
        <Text className="mt-6 text-center font-bold text-lg text-black/60">
          chatSessionId
        </Text>
        <Text className="mt-2 text-center font-extrabold text-2xl text-black">
          {chatSessionId ?? '세션 없음'}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        className="rounded-2xl bg-black py-4"
        onPress={() => navigate('Home')}
        style={({ pressed }) => ({
          opacity: pressed ? 0.84 : 1,
        })}
      >
        <Text className="text-center font-extrabold text-xl text-white">
          홈으로 가기
        </Text>
      </Pressable>
    </View>
  );
}

export default ConversationScreen;
