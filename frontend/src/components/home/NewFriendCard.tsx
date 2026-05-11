import { Image, Pressable, Text, View } from 'react-native';

import RightArrowIcon from '../../assets/icons/arrow/rightArrowIcon.svg';

const CAMERA_IMAGE = require('../../assets/images/webp/home/camera.webp');

type NewFriendCardProps = {
  cardWidth: number;
  onPress: () => void;
};

function NewFriendCard({ cardWidth, onPress }: NewFriendCardProps) {
  return (
    <View className="items-center" style={{ width: cardWidth }}>
      <View className="mt-20 h-[246px] w-full items-center justify-center overflow-visible rounded-[32px] bg-tertiary">
        <View className="absolute bottom-12 left-6 size-16 rounded-full bg-primary" />
        <Image
          className="absolute -top-16 h-[292px] w-[330px]"
          resizeMode="contain"
          source={CAMERA_IMAGE}
        />
      </View>

      <Text className="mt-10 text-center font-cafe text-[44px] leading-[58px] text-black">
        새로운{`\n`}친구 찾기
      </Text>
      <Text className="mt-4 text-center font-cafeAir text-lg leading-7 text-black">
        사물을 찍어서 친구를 만들어보아요!
      </Text>
      <Pressable
        accessibilityRole="button"
        className="mt-7 h-[68px] w-full overflow-hidden rounded-full border border-black/5 bg-white"
        onPress={onPress}
      >
        {({ pressed }) => (
          <View
            className={`h-full w-full flex-row items-center justify-center ${
              pressed ? 'opacity-70' : 'opacity-100'
            }`}
          >
            <Text className="font-cafe text-lg leading-7 text-black">
              친구 만들러 가기
            </Text>
            <RightArrowIcon height={24} width={24} />
          </View>
        )}
      </Pressable>
    </View>
  );
}

export default NewFriendCard;
