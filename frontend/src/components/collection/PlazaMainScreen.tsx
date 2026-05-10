import { ImageBackground, Pressable, Text, View } from 'react-native';

import CharacterStateCard from './CharacterStateCard';

const plazaBackground = require('../../assets/images/collection/backgound.png');

function PlazaMainScreen({
  friendCount,
  isError,
  isLoading,
  onInventoryPress,
}: {
  friendCount: number;
  isError: boolean;
  isLoading: boolean;
  onInventoryPress: () => void;
}) {
  return (
    <ImageBackground
      className="flex-1"
      resizeMode="cover"
      source={plazaBackground}
    >
      <View className="flex-1 px-6 pt-12">
        <View className="items-end">
          <View className="flex-row items-center gap-3 rounded-full bg-white/85 px-4 py-3 shadow-sm">
            <Text className="font-extrabold text-sm text-[#2F6B2F]">
              {friendCount}명의 친구
            </Text>
            <Pressable
              accessibilityRole="button"
              className="rounded-full bg-primary px-4 py-2"
              onPress={onInventoryPress}
            >
              <Text className="font-extrabold text-sm text-black">
                모든 친구 보기
              </Text>
            </Pressable>
          </View>
        </View>

        {isLoading ? (
          <View className="mt-44">
            <CharacterStateCard
              description="광장에 친구들을 부르고 있어요."
              title="친구들을 찾는 중이에요"
            />
          </View>
        ) : isError ? (
          <View className="mt-44">
            <CharacterStateCard
              description="잠시 후 다시 시도해주세요."
              title="친구들을 불러오지 못했어요"
              tone="error"
            />
          </View>
        ) : null}
      </View>
    </ImageBackground>
  );
}

export default PlazaMainScreen;
