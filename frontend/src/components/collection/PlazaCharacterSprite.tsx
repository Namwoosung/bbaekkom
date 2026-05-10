import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePlazaCharacterIdleAnimation } from '../../hooks/collection/usePlazaCharacterIdleAnimation';
import { usePlazaSpecialActionCycle } from '../../hooks/collection/usePlazaSpecialActionCycle';
import type { CharacterSummary } from '../../types/character';
import {
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';
import PlazaSurpriseAnimation from './PlazaSurpriseAnimation';
import PlazaWiggleAnimation from './PlazaWiggleAnimation';
import SpeechBubble from './SpeechBubble';
import GreetingHandAnimation from '../conversation/GreetingHandAnimation';
import HappyJumpAnimation from '../conversation/HappyJumpAnimation';
import LaughRollAnimation from '../conversation/LaughRollAnimation';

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
  const specialAction = usePlazaSpecialActionCycle(character.characterId);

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
            <HappyJumpAnimation
              triggerKey={
                specialAction.action === 'happyJump'
                  ? specialAction.triggerKey
                  : 0
              }
              variant="sprite"
            >
              <LaughRollAnimation
                triggerKey={
                  specialAction.action === 'laughRoll'
                    ? specialAction.triggerKey
                    : 0
                }
                variant="sprite"
              >
                <PlazaWiggleAnimation
                  triggerKey={
                    specialAction.action === 'wiggle'
                      ? specialAction.triggerKey
                      : 0
                  }
                >
                  <PlazaSurpriseAnimation
                    triggerKey={
                      specialAction.action === 'surprise'
                        ? specialAction.triggerKey
                        : 0
                    }
                  >
                    <CharacterArtwork
                      imageUrl={getCharacterDisplayImageUrl(character)}
                      sizeClassName="h-24 w-24"
                    />
                  </PlazaSurpriseAnimation>
                </PlazaWiggleAnimation>
              </LaughRollAnimation>
            </HappyJumpAnimation>
            <GreetingHandAnimation
              placement="sprite"
              triggerKey={
                specialAction.action === 'wave' ? specialAction.triggerKey : 0
              }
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
