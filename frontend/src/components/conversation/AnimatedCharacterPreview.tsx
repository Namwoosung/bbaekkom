import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import CompositedCharacterArtwork from '../character/CompositedCharacterArtwork';
import type { CharacterDetail } from '../../types/character';
import BubblePopReactionAnimation from './BubblePopReactionAnimation';
import GreetingHandAnimation from './GreetingHandAnimation';
import HappyJumpAnimation from './HappyJumpAnimation';
import LaughRollAnimation from './LaughRollAnimation';
import ListeningEarAnimation from './ListeningEarAnimation';
import ThinkingAnimation from './ThinkingAnimation';

type AnimatedCharacterPreviewProps = {
  character: CharacterDetail | null;
  emotion?: string | null;
  frameless?: boolean;
  bubblePopReactionDirection?: -1 | 1;
  bubblePopReactionKey?: number;
  onBubblePopReactionComplete?: () => void;
  greetingAnimationKey?: number;
  happyJumpAnimationKey?: number;
  laughAnimationKey?: number;
  isListening?: boolean;
  isThinking?: boolean;
};

function AnimatedCharacterPreview({
  character,
  emotion,
  frameless = false,
  bubblePopReactionDirection = 1,
  bubblePopReactionKey = 0,
  onBubblePopReactionComplete,
  greetingAnimationKey = 0,
  happyJumpAnimationKey = 0,
  laughAnimationKey = 0,
  isListening = false,
  isThinking = false,
}: AnimatedCharacterPreviewProps) {
  // listening 시 캐릭터에 원근감 적용 — 오른쪽이 살짝 앞으로 나오는 효과
  const characterRotateY = useSharedValue(0);

  useEffect(() => {
    characterRotateY.value = withTiming(isListening ? -40 : 0, { duration: 400 });
  }, [isListening, characterRotateY]);

  const characterPerspectiveStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateY: `${characterRotateY.value}deg` },
    ],
  }));

  if (frameless) {
    return (
      <Animated.View className="items-center justify-center" style={characterPerspectiveStyle}>
        <BubblePopReactionAnimation
          direction={bubblePopReactionDirection}
          onComplete={onBubblePopReactionComplete}
          triggerKey={bubblePopReactionKey}
        >
          <HappyJumpAnimation triggerKey={happyJumpAnimationKey}>
            <LaughRollAnimation triggerKey={laughAnimationKey}>
              <View className="h-80 w-80 items-center justify-center overflow-visible">
                <CompositedCharacterArtwork
                  baseImageUrl={
                    character?.baseImageUrl ??
                    character?.baseImage?.imageUrl ??
                    character?.characterImageUrl
                  }
                  emotion={emotion ?? character?.defaultEmotion}
                  faceAssets={character?.faceAssets}
                  facePosition={character?.facePosition}
                  size={288}
                  isThinking={isThinking}
                />
                <GreetingHandAnimation triggerKey={greetingAnimationKey} />
                <ListeningEarAnimation isListening={isListening} />
                <ThinkingAnimation isThinking={isThinking} />
              </View>
            </LaughRollAnimation>
          </HappyJumpAnimation>
        </BubblePopReactionAnimation>
      </Animated.View>
    );
  }

  return (
    <View className="rounded-2xl bg-white px-4 pb-4 pt-5">
      <View className="items-center">
        <BubblePopReactionAnimation
          direction={bubblePopReactionDirection}
          onComplete={onBubblePopReactionComplete}
          triggerKey={bubblePopReactionKey}
        >
          <HappyJumpAnimation triggerKey={happyJumpAnimationKey}>
            <LaughRollAnimation triggerKey={laughAnimationKey}>
              <View className="h-72 w-72 items-center justify-center overflow-hidden rounded-2xl bg-background-base">
                <CompositedCharacterArtwork
                  baseImageUrl={
                    character?.baseImageUrl ??
                    character?.baseImage?.imageUrl ??
                    character?.characterImageUrl
                  }
                  emotion={emotion ?? character?.defaultEmotion}
                  faceAssets={character?.faceAssets}
                  facePosition={character?.facePosition}
                  size={224}
                />
                <GreetingHandAnimation triggerKey={greetingAnimationKey} />
              </View>
            </LaughRollAnimation>
          </HappyJumpAnimation>
        </BubblePopReactionAnimation>

        <Text className="mt-4 text-center font-extrabold text-2xl text-black">
          {character?.characterName ?? character?.objectName ?? '캐릭터'}
        </Text>
      </View>
    </View>
  );
}

export default AnimatedCharacterPreview;
