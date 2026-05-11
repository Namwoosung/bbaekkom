import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { usePlazaCharacterIdleAnimation } from '../../hooks/collection/usePlazaCharacterIdleAnimation';
import type { PlazaMotionTarget } from '../../hooks/collection/usePlazaCrowdController';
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

const GATHER_REACTION_HEARTS = ['❤️', '🧡', '💛', '💚', '💙'];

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
  motionTarget,
  onPress,
  speechBubbleMessage,
}: {
  character: CharacterSummary;
  layout: PlazaCharacterLayout;
  motionTarget: PlazaMotionTarget | null;
  onPress: () => void;
  speechBubbleMessage: string | null;
}) {
  const revealOpacity = useSharedValue(0.2);
  const revealHopY = useSharedValue(0);
  const animatedStyle = usePlazaCharacterIdleAnimation({
    baseScale: layout.scale,
    baseZIndex: layout.zIndex,
    bounds: layout.bounds,
    motionTarget: motionTarget
      ? {
          commandId: motionTarget.commandId,
          delayMs: motionTarget.delayMs,
          durationScale: motionTarget.durationScale,
          hopCount: motionTarget.hopCount,
          x: motionTarget.x - layout.centerX,
          y: motionTarget.y - layout.centerY,
        }
      : null,
    hopHeight: 9 + (layout.zIndex % 3) * 3,
    perspectiveStrength: 0.0065,
  });
  const specialAction = usePlazaSpecialActionCycle(character.characterId);
  const [isGatherBubbleVisible, setIsGatherBubbleVisible] = useState(false);
  const [gatherBubbleHeart, setGatherBubbleHeart] = useState(
    GATHER_REACTION_HEARTS[0],
  );
  const lastGatherBubbleCommandIdRef = useRef<number | null>(null);
  const motionCommandId = motionTarget?.commandId;
  const motionDelayMs = motionTarget?.delayMs;
  const shouldShowReaction = motionTarget?.showReaction === true;
  const revealStyle = useAnimatedStyle(() => ({
    opacity: revealOpacity.value,
  }));
  const revealHopStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: revealHopY.value }],
  }));

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      revealHopY.value = withSequence(
        withTiming(-10, {
          duration: 140,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(0, {
          duration: 180,
          easing: Easing.in(Easing.quad),
        }),
      );
    }, 100);

    revealOpacity.value = 0.2;
    revealOpacity.value = withTiming(1, {
      duration: 650,
      easing: Easing.out(Easing.quad),
    });

    return () => clearTimeout(timeoutId);
  }, [character.characterId, revealHopY, revealOpacity]);

  useEffect(() => {
    if (
      motionCommandId === undefined ||
      motionDelayMs === undefined ||
      !shouldShowReaction ||
      lastGatherBubbleCommandIdRef.current === motionCommandId
    ) {
      return;
    }

    lastGatherBubbleCommandIdRef.current = motionCommandId;
    const showTimeoutId = setTimeout(() => {
      setGatherBubbleHeart(getRandomGatherReactionHeart());
      setIsGatherBubbleVisible(true);
    }, motionDelayMs);
    const hideTimeoutId = setTimeout(() => {
      setIsGatherBubbleVisible(false);
    }, motionDelayMs + 500);

    return () => {
      clearTimeout(showTimeoutId);
      clearTimeout(hideTimeoutId);
    };
  }, [motionCommandId, motionDelayMs, shouldShowReaction]);

  return (
    <Animated.View
      className="absolute items-center justify-center"
      style={[getContainerStyle(layout), animatedStyle, revealStyle]}
    >
      <Animated.View style={revealHopStyle}>
        {isGatherBubbleVisible ? (
          <GatherReactionBubble
            align={layout.bubbleAlign}
            heart={gatherBubbleHeart}
          />
        ) : (
          <SpeechBubble
            align={layout.bubbleAlign}
            message={speechBubbleMessage ?? ''}
            visible={speechBubbleMessage !== null}
          />
        )}
        <Pressable
          accessibilityLabel={`${getCharacterDisplayName(character)} 상세 보기`}
          accessibilityRole="button"
          onPress={() => setTimeout(onPress, 0)}
        >
          <View>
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
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

function GatherReactionBubble({
  align,
  heart,
}: {
  align: 'center' | 'left' | 'right';
  heart: string;
}) {
  return (
    <View
      className={`absolute -top-10 z-50 flex-row ${getBubbleWrapperClassName(
        align,
      )}`}
      pointerEvents="none"
      style={{ width: 120 }}
    >
      <View className="rounded-full border border-white/70 bg-white/95 px-3 py-1.5 shadow-sm">
        <Text className="text-center text-base font-extrabold leading-5 text-[#3F5F2C]">
          {heart}
        </Text>
      </View>
    </View>
  );
}

function getRandomGatherReactionHeart() {
  return GATHER_REACTION_HEARTS[
    Math.floor(Math.random() * GATHER_REACTION_HEARTS.length)
  ];
}

function getBubbleWrapperClassName(align: 'center' | 'left' | 'right') {
  if (align === 'left') {
    return 'left-0 justify-start';
  }

  if (align === 'right') {
    return 'right-0 justify-end';
  }

  return 'self-center justify-center';
}

function getContainerStyle(layout: PlazaCharacterLayout) {
  return {
    left: layout.left,
    top: layout.top,
  };
}

export default PlazaCharacterSprite;
