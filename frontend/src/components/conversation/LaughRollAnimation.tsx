import { useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type LaughRollAnimationProps = {
  children: ReactNode;
  triggerKey: number;
};

const ROLL_MS = 680;
const SETTLE_MS = 260;
const RETURN_MS = ROLL_MS * 1.25;
const TOTAL_MS = ROLL_MS * 2.35 + RETURN_MS + SETTLE_MS + 80;

function LaughRollAnimation({ children, triggerKey }: LaughRollAnimationProps) {
  const { width } = useWindowDimensions();
  const [isRolling, setIsRolling] = useState(false);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);

  useEffect(() => {
    if (triggerKey <= 0) {
      return;
    }

    setIsRolling(true);

    translateX.value = 0;
    translateY.value = 0;
    rotate.value = 0;
    scaleX.value = 1;
    scaleY.value = 1;
    const rollDistance = Math.max(120, width * 0.42);

    translateX.value = withSequence(
      withTiming(rollDistance, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(-rollDistance, { duration: ROLL_MS * 1.35, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: RETURN_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: SETTLE_MS, easing: Easing.out(Easing.back(1.4)) }),
    );
    translateY.value = withSequence(
      withTiming(6, { duration: ROLL_MS * 0.5, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: ROLL_MS * 0.5, easing: Easing.out(Easing.quad) }),
      withTiming(6, { duration: ROLL_MS * 0.7, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: ROLL_MS * 0.65, easing: Easing.out(Easing.quad) }),
      withTiming(3, { duration: ROLL_MS * 0.35, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: SETTLE_MS, easing: Easing.out(Easing.quad) }),
    );
    rotate.value = withSequence(
      withTiming(360, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(-360, { duration: ROLL_MS * 1.35, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: RETURN_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: SETTLE_MS, easing: Easing.out(Easing.back(1.6)) }),
    );
    scaleX.value = withSequence(
      withTiming(1.04, { duration: ROLL_MS, easing: Easing.out(Easing.quad) }),
      withTiming(0.98, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(1.04, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(0.99, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: SETTLE_MS, easing: Easing.out(Easing.quad) }),
    );
    scaleY.value = withSequence(
      withTiming(0.97, { duration: ROLL_MS, easing: Easing.out(Easing.quad) }),
      withTiming(1.02, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(0.97, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(1.01, { duration: ROLL_MS, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: SETTLE_MS, easing: Easing.out(Easing.quad) }),
    );

    const hideTimer = setTimeout(() => {
      setIsRolling(false);
    }, TOTAL_MS);

    return () => {
      clearTimeout(hideTimer);
    };
  }, [rotate, scaleX, scaleY, translateX, translateY, triggerKey, width]);

  const rollStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
      { scaleX: scaleX.value },
      { scaleY: scaleY.value },
    ],
  }));

  return (
    <Animated.View style={isRolling ? rollStyle : undefined}>
      {children}
    </Animated.View>
  );
}

export default LaughRollAnimation;
