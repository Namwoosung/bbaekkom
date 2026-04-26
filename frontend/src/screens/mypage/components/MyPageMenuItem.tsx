import { Pressable, Text, View } from 'react-native';

type MyPageMenuItemProps = {
  label: string;
  onPress?: () => void;
  rightText?: string;
  showChevron?: boolean;
  destructive?: boolean;
};

function MyPageMenuItem({
  label,
  onPress,
  rightText,
  showChevron = false,
  destructive = false,
}: MyPageMenuItemProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      className="min-h-16 flex-row items-center justify-between px-8 py-5 active:bg-background-base"
      disabled={!onPress}
      onPress={onPress}
    >
      <Text
        className={`font-bold text-lg ${
          destructive ? 'text-error' : 'text-black'
        }`}
      >
        {label}
      </Text>
      <View className="min-w-8 items-end">
        {rightText ? (
          <Text className="font-bold text-base text-black/50">{rightText}</Text>
        ) : null}
        {showChevron ? (
          <Text className="font-light text-4xl leading-9 text-black">›</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default MyPageMenuItem;
