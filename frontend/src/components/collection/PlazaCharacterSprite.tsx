import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePlazaCharacterIdleAnimation } from '../../hooks/collection/usePlazaCharacterIdleAnimation';
import type { CharacterSummary } from '../../types/character';
import {
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';
import SpeechBubble from './SpeechBubble';

export type PlazaCharacterLayout = {
  bubbleAlign: 'center' | 'left' | 'right';
  bounds: {
    maxX: number;
    maxY: number;
    minX: number;
    minY: number;
  };
  centerX: number;
  centerY: number;
  left: number;
  scale: number;
  top: number;
  zIndex: number;
};

function PlazaCharacterSprite({
  character,
  layout,
  nearbyLayouts,
  onPress,
  speechBubbleMessage,
}: {
  character: CharacterSummary;
  layout: PlazaCharacterLayout;
  nearbyLayouts: PlazaCharacterLayout[];
  onPress: () => void;
  speechBubbleMessage: string | null;
}) {
  const animatedStyle = usePlazaCharacterIdleAnimation({
    baseScale: layout.scale,
    baseZIndex: layout.zIndex,
    bounds: layout.bounds,
    collisionPoints: nearbyLayouts.map((nearbyLayout) => ({
      x: nearbyLayout.centerX - layout.centerX,
      y: nearbyLayout.centerY - layout.centerY,
    })),
    delay: layout.zIndex * 18,
    hopHeight: 9 + (layout.zIndex % 3) * 3,
    perspectiveStrength: 0.0065,
  });

  return (
    <Animated.View
      className="absolute items-center justify-center"
      style={[getContainerStyle(layout), animatedStyle]}
    >
      <SpeechBubble
        align={layout.bubbleAlign}
        message={speechBubbleMessage ?? ''}
        visible={speechBubbleMessage !== null}
      />
      <Pressable
        accessibilityLabel={`${getCharacterDisplayName(character)} 상세 보기`}
        accessibilityRole="button"
        onPress={onPress}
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
    </Animated.View>
  );
}

function getContainerStyle(layout: PlazaCharacterLayout) {
  return {
    left: layout.left,
    top: layout.top,
  };
}

export default PlazaCharacterSprite;
