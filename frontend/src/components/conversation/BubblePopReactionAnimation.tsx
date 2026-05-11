import { useEffect, useRef, type ReactNode } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type BubblePopReactionAnimationProps = {
  children: ReactNode;
  direction: -1 | 1;
  onComplete?: () => void;
  triggerKey: number;
};

const BLAST_MS = 160;
const FALL_MS = 220;
const LYING_MS = 260;
const STAND_MS = 520;
const RETURN_PREPARE_MS = 120;
const RETURN_JUMP_MS = 260;
const RETURN_LAND_MS = 150;
const RETURN_RECOVER_MS = 140;
const SETTLE_MS = 360;

function BubblePopReactionAnimation({
  children,
  direction,
  onComplete,
  triggerKey,
}: BubblePopReactionAnimationProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (triggerKey <= 0) {
      return;
    }

    translateX.value = 0;
    translateY.value = 0;
    rotate.value = 0;
    scaleX.value = 1;
    scaleY.value = 1;

    translateX.value = withSequence(
      withTiming(direction * 112, {
        duration: BLAST_MS,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(direction * 154, {
        duration: FALL_MS,
        easing: Easing.out(Easing.cubic),
      }),
      withTiming(direction * 154, { duration: LYING_MS + STAND_MS }),
      withTiming(direction * 154, { duration: RETURN_PREPARE_MS }),
      withTiming(direction * 86, {
        duration: RETURN_JUMP_MS,
        easing: Easing.inOut(Easing.cubic),
      }),
      withTiming(0, {
        duration: RETURN_LAND_MS,
        easing: Easing.inOut(Easing.cubic),
      }),
      withTiming(0, { duration: RETURN_RECOVER_MS }),
    );
    translateY.value = withSequence(
      withTiming(-104, {
        duration: BLAST_MS,
        easing: Easing.out(Easing.cubic),
      }),
      withTiming(30, {
        duration: FALL_MS,
        easing: Easing.in(Easing.quad),
      }),
      withTiming(30, { duration: LYING_MS + STAND_MS }),
      withTiming(42, {
        duration: RETURN_PREPARE_MS,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(-42, {
        duration: RETURN_JUMP_MS,
        easing: Easing.out(Easing.cubic),
      }),
      withTiming(18, {
        duration: RETURN_LAND_MS,
        easing: Easing.in(Easing.quad),
      }),
      withTiming(0, {
        duration: RETURN_RECOVER_MS,
        easing: Easing.out(Easing.back(1.4)),
      }),
    );

    rotate.value = withSequence(
      withTiming(direction * 24, {
        duration: BLAST_MS,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(direction * 88, {
        duration: FALL_MS,
        easing: Easing.out(Easing.cubic),
      }),
      withTiming(direction * 88, { duration: LYING_MS }),
      withTiming(0, {
        duration: STAND_MS,
        easing: Easing.out(Easing.back(1.35)),
      }),
      withTiming(0, { duration: RETURN_PREPARE_MS }),
      withTiming(direction * -8, {
        duration: RETURN_JUMP_MS,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(direction * 4, {
        duration: RETURN_LAND_MS,
        easing: Easing.in(Easing.quad),
      }),
      withTiming(0, { duration: RETURN_RECOVER_MS, easing: Easing.out(Easing.quad) }),
    );
    scaleX.value = withSequence(
      withTiming(0.88, { duration: BLAST_MS, easing: Easing.out(Easing.quad) }),
      withTiming(1.28, { duration: FALL_MS, easing: Easing.inOut(Easing.quad) }),
      withTiming(1.28, { duration: LYING_MS }),
      withTiming(1, { duration: STAND_MS, easing: Easing.out(Easing.back(1.25)) }),
      withTiming(1.28, { duration: RETURN_PREPARE_MS, easing: Easing.out(Easing.quad) }),
      withTiming(0.86, { duration: RETURN_JUMP_MS, easing: Easing.out(Easing.cubic) }),
      withTiming(1.24, { duration: RETURN_LAND_MS, easing: Easing.in(Easing.quad) }),
      withTiming(1, { duration: RETURN_RECOVER_MS, easing: Easing.out(Easing.back(1.4)) }),
    );
    scaleY.value = withSequence(
      withTiming(1.12, { duration: BLAST_MS, easing: Easing.out(Easing.quad) }),
      withTiming(0.68, { duration: FALL_MS, easing: Easing.inOut(Easing.quad) }),
      withTiming(0.68, { duration: LYING_MS }),
      withTiming(1, { duration: STAND_MS, easing: Easing.out(Easing.back(1.25)) }),
      withTiming(0.72, { duration: RETURN_PREPARE_MS, easing: Easing.out(Easing.quad) }),
      withTiming(1.24, { duration: RETURN_JUMP_MS, easing: Easing.out(Easing.cubic) }),
      withTiming(0.76, { duration: RETURN_LAND_MS, easing: Easing.in(Easing.quad) }),
      withTiming(1, { duration: RETURN_RECOVER_MS, easing: Easing.out(Easing.back(1.4)) }),
    );

    const completeTimer = setTimeout(() => {
      onCompleteRef.current?.();
    }, BLAST_MS + FALL_MS + LYING_MS + STAND_MS + RETURN_PREPARE_MS + RETURN_JUMP_MS + RETURN_LAND_MS + RETURN_RECOVER_MS + SETTLE_MS);

    return () => {
      clearTimeout(completeTimer);
    };
  }, [
    direction,
    rotate,
    scaleX,
    scaleY,
    translateX,
    translateY,
    triggerKey,
  ]);

  const reactionStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
      { scaleX: scaleX.value },
      { scaleY: scaleY.value },
    ],
  }));

  return <Animated.View style={reactionStyle}>{children}</Animated.View>;
}

export default BubblePopReactionAnimation;
