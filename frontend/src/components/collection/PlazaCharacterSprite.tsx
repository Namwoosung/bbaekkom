import { Pressable, View } from 'react-native';

import type { CharacterSummary } from '../../types/character';
import {
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';

export type PlazaCharacterLayout = {
  left: number;
  scale: number;
  top: number;
  zIndex: number;
};

function PlazaCharacterSprite({
  character,
  layout,
  onPress,
}: {
  character: CharacterSummary;
  layout: PlazaCharacterLayout;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`${getCharacterDisplayName(character)} 상세 보기`}
      accessibilityRole="button"
      className="absolute items-center justify-center"
      onPress={onPress}
      style={getContainerStyle(layout)}
    >
      {({ pressed }) => (
        <View className={pressed ? 'scale-95 opacity-80' : ''}>
          <CharacterArtwork
            imageUrl={getCharacterDisplayImageUrl(character)}
            sizeClassName="h-24 w-24"
          />
        </View>
      )}
    </Pressable>
  );
}

function getContainerStyle(layout: PlazaCharacterLayout) {
  return {
    left: layout.left,
    top: layout.top,
    transform: [{ scale: layout.scale }],
    zIndex: layout.zIndex,
  };
}

export default PlazaCharacterSprite;
