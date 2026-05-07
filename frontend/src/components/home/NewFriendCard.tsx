import { Image, Pressable, Text, View } from 'react-native';

const CAMERA_IMAGE = require('../../assets/images/home/camera.png');

function NewFriendCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      className="mt-6 overflow-hidden rounded-[32px] bg-white shadow-sm"
      onPress={onPress}
    >
      {({ pressed }) => (
        <View className={pressed ? 'opacity-80' : 'opacity-100'}>
          <View className="bg-tertiary h-[232px] items-center justify-center overflow-hidden">
            <View className="absolute bottom-6 left-12 size-16 rounded-full bg-primary" />
            <Image
              className="h-[210px] w-[270px]"
              resizeMode="contain"
              source={CAMERA_IMAGE}
            />
          </View>

          <View className="bg-white px-7 pb-7 pt-6">
            <Text className="font-cafe text-[32px] leading-[44px] text-black">
              새로운 친구 찾기
            </Text>
            <View className="mt-1 flex-row items-center justify-between">
              <Text className="flex-1 font-regular text-[15px] leading-6 text-black">
                사물을 찍어서 친구를 만들어보아요!
              </Text>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

export default NewFriendCard;
