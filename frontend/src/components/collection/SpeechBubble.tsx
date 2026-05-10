import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

function SpeechBubble({
  align,
  message,
  visible,
}: {
  align: 'center' | 'left' | 'right';
  message: string;
  visible: boolean;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(visible ? 1 : 0, { duration: 260 });
  }, [progress, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: -8 * progress.value }],
  }));

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      className={`absolute -top-12 z-50 flex-row ${getWrapperClassName(
        align,
      )}`}
      pointerEvents="none"
      style={[animatedStyle, { width: 260 }]}
    >
      <View className="max-w-[250px] rounded-3xl border border-white/70 bg-white/95 px-3 py-2 shadow-sm">
        <Text
          className="text-center font-extrabold text-xs leading-4 text-[#3F5F2C]"
          numberOfLines={2}
        >
          {message}
        </Text>
        <View className="absolute -bottom-1 left-1/2 h-3 w-3 -translate-x-1 rotate-45 bg-white/95" />
      </View>
    </Animated.View>
  );
}

function getWrapperClassName(align: 'center' | 'left' | 'right') {
  if (align === 'left') {
    return 'left-0 justify-start';
  }

  if (align === 'right') {
    return 'right-0 justify-end';
  }

  return 'self-center justify-center';
}

export default SpeechBubble;
