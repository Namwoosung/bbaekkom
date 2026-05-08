import { Pressable, Text, View } from 'react-native';

import CupCharacter from '../../assets/images/collection/CupCharacter';
import type { CharacterSummary } from '../../types/character';
import {
  getCharacterDisplayName,
  getCharacterDisplayImageUrl,
  getParticle,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';

function CollectionHero({
  character,
  cardClassName,
  isLoading,
  message,
  onPress,
}: {
  character?: CharacterSummary;
  cardClassName: string;
  isLoading: boolean;
  message: string;
  onPress: () => void;
}) {
  const characterName = character ? getCharacterDisplayName(character) : '';

  return (
    <Pressable
      accessibilityRole="button"
      className="overflow-hidden rounded-3xl bg-white p-5 shadow-sm"
      disabled={!character}
      onPress={onPress}
    >
      <View className="flex-row items-center gap-5">
        <View
          className={`h-32 w-32 items-center justify-center overflow-hidden rounded-3xl ${cardClassName}`}
        >
          {isLoading ? (
            <View className="h-20 w-20 rounded-full bg-white/60" />
          ) : character ? (
            <CharacterArtwork
              imageUrl={getCharacterDisplayImageUrl(character)}
              sizeClassName="h-32 w-32"
            />
          ) : (
            <CupCharacter />
          )}
        </View>
        <View className="flex-1">
          <Text className="font-extrabold text-2xl leading-8 text-black">
            {character
              ? `${characterName}${getParticle(characterName, '과', '와')} 놀아볼까요?`
              : '새 친구를 기다리고 있어요'}
          </Text>
          <Text className="mt-2 font-bold text-sm leading-5 text-black/50">
            {message}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default CollectionHero;
