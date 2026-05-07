import { Text, View } from 'react-native';

import type { CharacterDetail } from '../../types/character';
import CharacterArtwork from '../collection/CharacterArtwork';
import HomeActionButton from './HomeActionButton';

type RecentObjectCardProps = {
  recentCharacter: CharacterDetail;
  isStartingConversation: boolean;
  onStartConversationPress: () => void;
};

function RecentObjectCard({
  recentCharacter,
  isStartingConversation,
  onStartConversationPress,
}: RecentObjectCardProps) {
  const objectLabel = recentCharacter.objectName
    ? `${recentCharacter.objectName} 친구`
    : '최근 대화한 친구';

  return (
    <View className="mt-5 overflow-hidden rounded-[28px] bg-white shadow-sm">
      <View className="bg-[#FFF4C7] px-6 pb-5 pt-6">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-4">
            <Text className="font-extrabold text-sm text-[#B7791F]">
              최근 대화 친구
            </Text>
            <Text
              className="mt-2 font-extrabold text-[28px] leading-[34px] text-[#1F2933]"
              numberOfLines={2}
            >
              {recentCharacter.characterName}
            </Text>
            <Text
              className="font-cafe mt-2 font-bold text-sm text-[#80641B]"
              numberOfLines={1}
            >
              {objectLabel}
            </Text>
          </View>

          <View className="h-32 w-32 items-center justify-center rounded-[24px] bg-white shadow-sm">
            <CharacterArtwork
              imageUrl={recentCharacter.characterImageUrl}
              sizeClassName="h-28 w-28"
            />
          </View>
        </View>
      </View>

      <View className="px-6 pb-6 pt-5">
        <Text className="font-bold text-base leading-6 text-[#4B5563]">
          지난 이야기를 이어가며 아이의 생각을 편안하게 들어볼 수 있어요.
        </Text>
        <HomeActionButton
          disabled={isStartingConversation}
          label={isStartingConversation ? '대화 준비 중...' : '대화 이어가기'}
          onPress={onStartConversationPress}
          variant="primary"
        />
      </View>
    </View>
  );
}

export default RecentObjectCard;
