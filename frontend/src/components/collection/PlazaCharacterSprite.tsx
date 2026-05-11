import { useEffect, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { usePlazaCharacterIdleAnimation } from '../../hooks/collection/usePlazaCharacterIdleAnimation';
import type { PlazaMotionTarget } from '../../hooks/collection/usePlazaCrowdController';
import {
  type PlazaSpecialAction,
  usePlazaSpecialActionCycle,
} from '../../hooks/collection/usePlazaSpecialActionCycle';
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
const PRESS_REACTION_ACTIONS: PlazaSpecialAction[] = [
  'wave',
  'happyJump',
  'laughRoll',
  'wiggle',
  'surprise',
];
const DRAG_START_THRESHOLD = 6;
const TAP_RELEASE_THRESHOLD = 8;
const DRAG_LIFT_OFFSET_Y = -18;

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
  currentPosition,
  layout,
  motionTarget,
  onDragEnd,
  speechBubbleMessage,
}: {
  character: CharacterSummary;
  currentPosition: {
    x: number;
    y: number;
  };
  layout: PlazaCharacterLayout;
  motionTarget: PlazaMotionTarget | null;
  onDragEnd: (point: { x: number; y: number }) => void;
  speechBubbleMessage: string | null;
}) {
  const revealOpacity = useSharedValue(0.2);
  const revealHopY = useSharedValue(0);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragRotate = useSharedValue(0);
  const dragScale = useSharedValue(1);
  const { animatedStyle, snapToTarget } = usePlazaCharacterIdleAnimation({
    baseScale: layout.scale,
    baseZIndex: layout.zIndex,
    bounds: layout.bounds,
    motionTarget: motionTarget
      ? {
          commandId: motionTarget.commandId,
          delayMs: motionTarget.delayMs,
          durationScale: motionTarget.durationScale,
          hopCount: motionTarget.hopCount,
          snap: motionTarget.snap,
          x: motionTarget.x - layout.centerX,
          y: motionTarget.y - layout.centerY,
        }
      : null,
    hopHeight: 9 + (layout.zIndex % 3) * 3,
    perspectiveStrength: 0.0065,
  });
  const specialAction = usePlazaSpecialActionCycle(character.characterId);
  const [pressReaction, setPressReaction] = useState<{
    action: PlazaSpecialAction;
    triggerKey: number;
  }>({ action: 'wave', triggerKey: 0 });
  const [isGatherBubbleVisible, setIsGatherBubbleVisible] = useState(false);
  const [gatherBubbleHeart, setGatherBubbleHeart] = useState(
    GATHER_REACTION_HEARTS[0],
  );
  const lastGatherBubbleCommandIdRef = useRef<number | null>(null);
  const currentPositionRef = useRef(currentPosition);
  const layoutCenterRef = useRef({ x: layout.centerX, y: layout.centerY });
  const onDragEndRef = useRef(onDragEnd);
  const snapToTargetRef = useRef(snapToTarget);
  const motionCommandId = motionTarget?.commandId;
  const motionDelayMs = motionTarget?.delayMs;
  const shouldSnapToMotionTarget = motionTarget?.snap === true;
  const shouldShowReaction = motionTarget?.showReaction === true;
  const revealStyle = useAnimatedStyle(() => ({
    opacity: revealOpacity.value,
  }));
  const revealHopStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: revealHopY.value }],
  }));
  const dragStyle = useAnimatedStyle(() => {
    const rawPerspectiveDragScale = 1 + dragY.value * 0.0038;
    const perspectiveDragScale = Math.min(
      Math.max(rawPerspectiveDragScale, 0.82),
      1.18,
    );

    return {
      transform: [
        { translateX: dragX.value },
        { translateY: dragY.value },
        { rotate: `${dragRotate.value}deg` },
        { scale: dragScale.value * perspectiveDragScale },
      ],
    };
  });
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > DRAG_START_THRESHOLD ||
        Math.abs(gestureState.dy) > DRAG_START_THRESHOLD,
      onPanResponderGrant: () => {
        dragScale.value = withTiming(1.08, {
          duration: 140,
          easing: Easing.out(Easing.quad),
        });
        dragRotate.value = withRepeat(
          withSequence(
            withTiming(-7, {
              duration: 130,
              easing: Easing.inOut(Easing.quad),
            }),
            withTiming(7, {
              duration: 130,
              easing: Easing.inOut(Easing.quad),
            }),
          ),
          -1,
          true,
        );
      },
      onPanResponderMove: (_, gestureState) => {
        dragX.value = gestureState.dx;
        dragY.value = gestureState.dy + DRAG_LIFT_OFFSET_Y;
      },
      onPanResponderRelease: (_, gestureState) => {
        const isTap =
          Math.abs(gestureState.dx) < TAP_RELEASE_THRESHOLD &&
          Math.abs(gestureState.dy) < TAP_RELEASE_THRESHOLD;

        if (isTap) {
          triggerPressReaction();
          releaseDrag(true);
        } else {
          const dropPoint = {
            x: currentPositionRef.current.x + gestureState.dx,
            y:
              currentPositionRef.current.y +
              gestureState.dy +
              DRAG_LIFT_OFFSET_Y,
          };

          snapToTargetRef.current({
            x: dropPoint.x - layoutCenterRef.current.x,
            y: dropPoint.y - layoutCenterRef.current.y,
          });
          dragX.value = 0;
          dragY.value = 0;
          onDragEndRef.current(dropPoint);
          releaseDrag(false);
        }
      },
      onPanResponderTerminate: () => releaseDrag(true),
      onStartShouldSetPanResponder: () => true,
    }),
  ).current;

  useEffect(() => {
    currentPositionRef.current = currentPosition;
    layoutCenterRef.current = { x: layout.centerX, y: layout.centerY };
    onDragEndRef.current = onDragEnd;
    snapToTargetRef.current = snapToTarget;
  }, [currentPosition, layout.centerX, layout.centerY, onDragEnd, snapToTarget]);

  function triggerPressReaction() {
    setPressReaction((current) => ({
      action: getRandomPressReactionAction(),
      triggerKey: current.triggerKey + 1,
    }));
  }

  function releaseDrag(resetPosition: boolean) {
    if (resetPosition) {
      dragX.value = withTiming(0, {
        duration: 220,
        easing: Easing.out(Easing.quad),
      });
      dragY.value = withTiming(0, {
        duration: 220,
        easing: Easing.out(Easing.quad),
      });
    }

    dragRotate.value = withTiming(0, {
      duration: 180,
      easing: Easing.out(Easing.quad),
    });
    dragScale.value = withTiming(1, {
      duration: 180,
      easing: Easing.out(Easing.quad),
    });
  }

  useEffect(() => {
    if (!shouldSnapToMotionTarget) {
      return;
    }

    dragX.value = 0;
    dragY.value = 0;
  }, [dragX, dragY, motionCommandId, shouldSnapToMotionTarget]);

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
        <Animated.View
          {...panResponder.panHandlers}
          accessible
          accessibilityLabel={`${getCharacterDisplayName(character)} 반응 보기`}
          accessibilityRole="button"
          style={dragStyle}
        >
          <View>
            <HappyJumpAnimation
              triggerKey={
                getActionTriggerKey('happyJump', specialAction, pressReaction)
              }
              variant="sprite"
            >
              <LaughRollAnimation
                triggerKey={
                  getActionTriggerKey('laughRoll', specialAction, pressReaction)
                }
                variant="sprite"
              >
                <PlazaWiggleAnimation
                  triggerKey={
                    getActionTriggerKey('wiggle', specialAction, pressReaction)
                  }
                >
                  <PlazaSurpriseAnimation
                    triggerKey={
                      getActionTriggerKey(
                        'surprise',
                        specialAction,
                        pressReaction,
                      )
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
                getActionTriggerKey('wave', specialAction, pressReaction)
              }
            />
          </View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function getActionTriggerKey(
  action: PlazaSpecialAction,
  specialAction: {
    action: PlazaSpecialAction;
    triggerKey: number;
  },
  pressReaction: {
    action: PlazaSpecialAction;
    triggerKey: number;
  },
) {
  const automaticTriggerKey =
    specialAction.action === action ? specialAction.triggerKey : 0;
  const pressTriggerKey =
    pressReaction.action === action ? pressReaction.triggerKey * 1000 : 0;

  return automaticTriggerKey + pressTriggerKey;
}

function getRandomPressReactionAction() {
  return PRESS_REACTION_ACTIONS[
    Math.floor(Math.random() * PRESS_REACTION_ACTIONS.length)
  ];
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
