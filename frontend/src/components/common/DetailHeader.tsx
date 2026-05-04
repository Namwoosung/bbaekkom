import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type DetailHeaderProps = {
  title: string;
  onBack: () => void;
  theme?: 'white' | 'transparent';
};

function DetailHeader({ title, onBack, theme = 'white' }: DetailHeaderProps) {
  const insets = useSafeAreaInsets();
  const isWhite = theme === 'white';

  return (
    <View
      className={`px-6 pb-4 ${
        isWhite ? 'border-b border-black/5 bg-white' : ''
      }`}
      style={{ paddingTop: Math.max(insets.top, 20) }}
    >
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityLabel="뒤로 가기"
          accessibilityRole="button"
          className="h-12 w-12 items-start justify-center"
          hitSlop={12}
          onPress={onBack}
        >
          <Text className="font-light text-4xl leading-10 text-black/40">
            ‹
          </Text>
        </Pressable>
        <Text className="font-extrabold text-2xl text-black">{title}</Text>
        <View className="h-12 w-12" />
      </View>
    </View>
  );
}

export default DetailHeader;
