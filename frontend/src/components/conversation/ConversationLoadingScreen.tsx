import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import CompositedCharacterArtwork from '../character/CompositedCharacterArtwork';
import type { CharacterDetail, CharacterSummary } from '../../types/character';

type ConversationLoadingScreenProps = {
  character?: CharacterDetail | CharacterSummary | null;
};

const CHARACTER_SIZE = 244;
const ZZZ_ITEMS = [
  { delay: 0, size: 18, x: 80 },
  { delay: 380, size: 24, x: 122 },
  { delay: 760, size: 30, x: 166 },
] as const;

function ConversationLoadingScreen({ character }: ConversationLoadingScreenProps) {
  const breatheProgress = useSharedValue(0);
  const sleepTilt = useSharedValue(0);
  const zzzProgress = useSharedValue(0);

  useEffect(() => {
    breatheProgress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    sleepTilt.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    zzzProgress.value = withRepeat(
      withTiming(1, { duration: 2100, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
    );

    return () => {
      cancelAnimation(breatheProgress);
      cancelAnimation(sleepTilt);
      cancelAnimation(zzzProgress);
    };
  }, [breatheProgress, sleepTilt, zzzProgress]);

  const sleepingCharacterStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: breatheProgress.value * 8 },
      { rotate: `${-5 + sleepTilt.value * 3}deg` },
      { scaleX: 1 + breatheProgress.value * 0.025 },
      { scaleY: 1 - breatheProgress.value * 0.025 },
    ],
  }));

  return (
    <View style={styles.screen}>
      <View style={styles.glow} />
      <View style={styles.sleepStage}>
        <Animated.View style={[styles.characterWrap, sleepingCharacterStyle]}>
          <CompositedCharacterArtwork
            baseImageUrl={
              (character as CharacterDetail | null | undefined)?.baseImageUrl ??
              (character as CharacterDetail | null | undefined)?.baseImage?.imageUrl ??
              character?.characterImageUrl ??
              character?.thumbnailImageUrl
            }
            emotion={(character as CharacterDetail | null | undefined)?.defaultEmotion}
            faceAssets={(character as CharacterDetail | null | undefined)?.faceAssets}
            facePosition={(character as CharacterDetail | null | undefined)?.facePosition}
            size={CHARACTER_SIZE}
          />
          <View style={styles.sleepShadow} />
        </Animated.View>

        {ZZZ_ITEMS.map((item, index) => (
          <ZzzBubble
            delay={item.delay}
            key={item.delay}
            progress={zzzProgress}
            size={item.size}
            x={item.x}
            y={index * -8}
          />
        ))}
      </View>

      <Text style={styles.title}>사물 친구를 깨우는 중...</Text>
      <Text style={styles.subtitle}>잠시만 기다려 주세요</Text>
    </View>
  );
}

function ZzzBubble({
  delay,
  progress,
  size,
  x,
  y,
}: {
  delay: number;
  progress: SharedValue<number>;
  size: number;
  x: number;
  y: number;
}) {
  const zzzStyle = useAnimatedStyle(() => {
    const delayedProgress = ((progress.value * 2100 - delay + 2100) % 2100) / 2100;

    return {
      opacity:
        delayedProgress < 0.12
          ? delayedProgress / 0.12
          : Math.max(0, 1 - delayedProgress * 1.1),
      transform: [
        { translateX: x + delayedProgress * 34 },
        { translateY: y - delayedProgress * 104 },
        { scale: 0.65 + delayedProgress * 0.65 },
        { rotate: `${-8 + delayedProgress * 12}deg` },
      ],
    };
  });

  return (
    <Animated.Text style={[styles.zzz, { fontSize: size }, zzzStyle]}>
      Z
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  characterWrap: {
    alignItems: 'center',
    height: CHARACTER_SIZE,
    justifyContent: 'center',
    overflow: 'visible',
    width: CHARACTER_SIZE,
  },
  glow: {
    backgroundColor: 'rgba(255, 216, 77, 0.18)',
    borderRadius: 180,
    height: 360,
    position: 'absolute',
    top: '24%',
    width: 360,
  },
  screen: {
    alignItems: 'center',
    backgroundColor: '#101D33',
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 28,
  },
  sleepShadow: {
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    borderRadius: 999,
    bottom: -18,
    height: 22,
    position: 'absolute',
    width: 150,
  },
  sleepStage: {
    alignItems: 'center',
    height: 330,
    justifyContent: 'center',
    marginBottom: 28,
    overflow: 'visible',
    width: 330,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 9,
  },
  title: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '900',
  },
  zzz: {
    color: '#FFFFFF',
    fontWeight: '900',
    left: 150,
    position: 'absolute',
    textShadowColor: 'rgba(125, 211, 252, 0.8)',
    textShadowOffset: { height: 0, width: 0 },
    textShadowRadius: 7,
    top: 86,
  },
});

export default ConversationLoadingScreen;
