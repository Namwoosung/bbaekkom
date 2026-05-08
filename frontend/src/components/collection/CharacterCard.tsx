import { Pressable, Text, View } from 'react-native';

import type { CharacterDetail, CharacterSummary } from '../../types/character';
import {
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
  hasCharacterName,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';

function CharacterCard({
  cardClassName,
  character,
  onPress,
}: {
  cardClassName: string;
  character: CharacterSummary | CharacterDetail;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="w-[48%] rounded-3xl border border-black/5 bg-white p-3 shadow-sm"
      onPress={onPress}
    >
      <View
        className={`aspect-square items-center justify-center overflow-hidden rounded-3xl ${cardClassName}`}
      >
        <CharacterArtwork
          imageUrl={getCharacterDisplayImageUrl(character)}
          sizeClassName="h-40 w-40"
        />
      </View>
      <Text
        className="mt-3 text-center font-extrabold text-lg text-black"
        numberOfLines={1}
      >
        {getCharacterDisplayName(character)}
      </Text>
      {!hasCharacterName(character) ? (
        <Text className="mt-1 text-center font-bold text-xs text-primary">
          이름을 지어주세요
        </Text>
      ) : null}
    </Pressable>
  );
}

export default CharacterCard;
