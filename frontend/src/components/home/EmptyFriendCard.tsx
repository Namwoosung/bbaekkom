import type { ReactNode } from 'react';
import { Image, Text, View } from 'react-native';

const QUESTION_MARK_IMAGE = require('../../assets/images/home/questionMark.png');
const HARD_SHADOW_OFFSET = {
  backgroundColor: 'rgba(0, 0, 0, 0.25)',
  transform: [{ translateY: 4 }],
};

function EmptyFriendCard() {
  return (
    <View className="pt-8">
      <View
        accessibilityLabel="최근 대화한 친구 없음"
        accessibilityRole="image"
        className="relative h-[264px] rounded-[32px] bg-primary"
      >
        <HardShadowBox
          className="absolute -top-8 left-0 right-[52px] h-[50px]"
          surfaceClassName="items-center justify-center rounded-[24px] bg-white"
        >
          <Text className="font-cafe font-bold text-[24px] leading-[34px] tracking-[1.2px] text-black">
            최근 대화한 친구
          </Text>
        </HardShadowBox>

        <HardShadowBox
          className="absolute bottom-[26px] left-[19px] h-[192px] w-[192px]"
          surfaceClassName="items-center justify-center rounded-full bg-[#FFFDF5]"
        >
          <Image
            className="h-[172px] w-[172px]"
            resizeMode="contain"
            source={QUESTION_MARK_IMAGE}
          />
        </HardShadowBox>

        <HardShadowBox
          className="absolute right-[26px] top-[64px] h-[107px] w-[140px]"
          surfaceClassName="justify-center rounded-[24px] rounded-bl-none bg-background-bubble px-[19px]"
        >
          <Text className="font-cafe font-extrabold text-xl leading-7 tracking-[1px] text-[#554200]">
            아직 친구가{'\n'}없어요 . . .
          </Text>
        </HardShadowBox>
      </View>
    </View>
  );
}

function HardShadowBox({
  children,
  className,
  surfaceClassName,
}: {
  children: ReactNode;
  className: string;
  surfaceClassName: string;
}) {
  return (
    <View className={className}>
      <View
        className={`absolute inset-0 ${surfaceClassName}`}
        style={HARD_SHADOW_OFFSET}
      />
      <View className={`absolute inset-0 ${surfaceClassName}`}>{children}</View>
    </View>
  );
}

export default EmptyFriendCard;
