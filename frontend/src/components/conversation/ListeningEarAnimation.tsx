import React, { useEffect } from 'react';
import { Image, type ImageSourcePropType, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const EAR_ASSET = require('../../assets/conversation/ear.png') as ImageSourcePropType;
const SMOKE_ASSET = require('../../assets/conversation/pop_smoke.png') as ImageSourcePropType;

const ENTER_MS = 320;
const TILT_MS = 600;
const EXIT_MS = 220;
const TILT_ANGLE = 12;

const EAR_WIDTH = 160;
const EAR_HEIGHT = 160;

type ListeningEarAnimationProps = {
  isListening: boolean;
};

function ListeningEarAnimation({ isListening }: ListeningEarAnimationProps) {
  const scaleX = useSharedValue(0);
  const opacity = useSharedValue(0);
  const rotate = useSharedValue(0);
  const smokeOpacity = useSharedValue(0);
  const smokeScale = useSharedValue(0);

  useEffect(() => {
    if (isListening) {
      scaleX.value = 0;
      opacity.value = 0;
      rotate.value = 0;
      smokeOpacity.value = 0;
      smokeScale.value = 0;

      scaleX.value = withSpring(1, { damping: 14, stiffness: 180 });
      opacity.value = withTiming(1, {
        duration: ENTER_MS * 0.6,
        easing: Easing.out(Easing.cubic),
      });

      // 귀 등장 시 연기 팝 이펙트 (GreetingHandAnimation의 smoke와 동일 패턴)
      smokeOpacity.value = withSequence(
        withTiming(1, { duration: 80 }),
        withTiming(0, { duration: 400, easing: Easing.out(Easing.quad) }),
      );
      smokeScale.value = withTiming(1.48, {
        duration: 480,
        easing: Easing.out(Easing.quad),
      });

      rotate.value = withSequence(
        withTiming(0, { duration: ENTER_MS }),
        withRepeat(
          withSequence(
            withTiming(-TILT_ANGLE, {
              duration: TILT_MS,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(0, {
              duration: TILT_MS,
              easing: Easing.inOut(Easing.sin),
            }),
          ),
          -1,
          false,
        ),
      );
    } else {
      cancelAnimation(rotate);
      scaleX.value = withTiming(0, {
        duration: EXIT_MS,
        easing: Easing.in(Easing.cubic),
      });
      opacity.value = withTiming(0, {
        duration: EXIT_MS * 0.7,
        easing: Easing.in(Easing.cubic),
      });
      rotate.value = withTiming(0, { duration: EXIT_MS });
    }
  }, [isListening, opacity, rotate, scaleX, smokeOpacity, smokeScale]);

  const enterExitStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scaleX: scaleX.value }],
  }));

  const tiltStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  // 등장 시 한 번만 재생되는 연기 팝
  const smokeStyle = useAnimatedStyle(() => ({
    opacity: smokeOpacity.value,
    transform: [{ scale: smokeScale.value }],
  }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: -(EAR_WIDTH * 0.5),
        top: '50%',
        transform: [{ translateY: -(EAR_HEIGHT / 2) }],
      }}
    >
      {/* 귀 등장 시 연기 팝 이펙트 — 귀보다 크게, 중앙에 오버레이 */}
      <Animated.Image
        source={SMOKE_ASSET}
        style={[
          {
            position: 'absolute',
            width: EAR_WIDTH * 1.6,
            height: EAR_HEIGHT * 1.6,
            top: -(EAR_HEIGHT * 0.3),
            left: -(EAR_WIDTH * 0.3),
          },
          smokeStyle,
        ]}
        resizeMode="contain"
      />

      <Animated.View style={enterExitStyle}>
        <Animated.View style={tiltStyle}>
          <Image
            source={EAR_ASSET}
            style={{ width: EAR_WIDTH, height: EAR_HEIGHT }}
            resizeMode="contain"
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

export default ListeningEarAnimation;
