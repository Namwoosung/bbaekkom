import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { CharacterDetail } from '../../types/character';
import { getCharacterDisplayName } from '../../utils/collection/characterDisplay';
import CharacterArtwork from '../collection/CharacterArtwork';

const HARD_SHADOW_OFFSET = {
  backgroundColor: 'rgba(0, 0, 0, 0.25)',
  transform: [{ translateY: 4 }],
};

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
  const characterName = getCharacterDisplayName(recentCharacter);

  return (
    <View className="pt-8">
      <View className="relative h-[264px] rounded-[32px] bg-primary">
        <HardShadowBox
          className="absolute -top-8 left-0 right-[52px] h-[50px]"
          surfaceClassName="items-center justify-center rounded-[24px] bg-white"
        >
          <Text className="font-bold font-cafe text-[24px] leading-[34px] tracking-[1.2px] text-black">
            최근 대화한 친구
          </Text>
        </HardShadowBox>

        <HardShadowBox
          className="absolute bottom-[26px] left-[19px] h-[192px] w-[192px]"
          surfaceClassName="items-center justify-center overflow-hidden rounded-full bg-[#FFFDF5]"
        >
          <CharacterArtwork
            imageUrl={recentCharacter.characterImageUrl}
            sizeClassName="h-[162px] w-[162px]"
          />
        </HardShadowBox>

        <HardShadowBox
          className="absolute right-[26px] top-[48px] h-[120px] w-[150px]"
          surfaceClassName="justify-center rounded-[24px] rounded-bl-none bg-background-bubble px-[18px]"
        >
          <Text
            className="font-cafe font-extrabold text-xl leading-7 tracking-[1px] text-[#554200]"
            numberOfLines={2}
          >
            안녕!{`\n`}나랑 놀자
          </Text>
          <Text
            className="mt-1 font-bold text-xs leading-5 text-[#7A6A40]"
            numberOfLines={1}
          >
            {isStartingConversation ? '대화 준비 중...' : objectLabel}
          </Text>
        </HardShadowBox>

        <Pressable
          accessibilityLabel={`${characterName}와 대화하러 가기`}
          accessibilityRole="button"
          className="absolute bottom-6 right-[26px] h-11 w-[150px] overflow-hidden rounded-[22px]"
          disabled={isStartingConversation}
          onPress={onStartConversationPress}
        >
          {({ pressed }) => (
            <View
              className={`h-full items-center justify-center rounded-[22px] bg-white ${
                pressed || isStartingConversation ? 'opacity-70' : 'opacity-100'
              }`}
            >
              <Text className="font-bold font-cafe text-base leading-6 text-[#554200]">
                {isStartingConversation ? '준비 중...' : '대화하러 가기'}
              </Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function HardShadowBox({
  children,
  className,
  surfaceClassName,
}: {
  children: ReactNode;
  className: string;
  surfaceClassName: string;
}) {
  return (
    <View className={className}>
      <View
        className={`absolute inset-0 ${surfaceClassName}`}
        style={HARD_SHADOW_OFFSET}
      />
      <View className={`absolute inset-0 ${surfaceClassName}`}>{children}</View>
    </View>
  );
}

export default RecentObjectCard;
