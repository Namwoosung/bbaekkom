import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

type MyPageMenuItemProps = {
  label: string;
  onPress?: () => void;
  rightText?: string;
  showChevron?: boolean;
  destructive?: boolean;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function MyPageMenuItem({
  label,
  onPress,
  rightText,
  showChevron = false,
  destructive = false,
}: MyPageMenuItemProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 10, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 10, stiffness: 200 });
  };

  return (
    <View className="mb-3 px-6">
      <AnimatedPressable
        accessibilityRole={onPress ? 'button' : undefined}
        className="min-h-16 flex-row items-center justify-between rounded-2xl bg-white px-6 py-5 shadow-sm active:bg-zinc-50/50"
        disabled={!onPress}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={animatedStyle}
      >
        <Text
          className={`font-bold text-lg ${
            destructive ? 'text-error' : 'text-black'
          }`}
        >
          {label}
        </Text>
        <View className="flex-row items-center">
          {rightText ? (
            <Text className="mr-2 font-bold text-base text-black/50">
              {rightText}
            </Text>
          ) : null}
          {showChevron ? (
            <Text className="font-light text-2xl leading-7 text-black/30">
              〉
            </Text>
          ) : null}
        </View>
      </AnimatedPressable>
    </View>
  );
}

export default MyPageMenuItem;
