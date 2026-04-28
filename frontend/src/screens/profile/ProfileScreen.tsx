import React, { useEffect, useMemo } from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { getProfile } from '../../api/profile/getProfile';
import MyPageMenuItem from '../../components/mypage/MyPageMenuItem';
import ProfileAvatar from '../../components/mypage/ProfileAvatar';
import { DEFAULT_PROFILE_ID, MOCK_PROFILE } from '../../mocks/profile';
import type { ScreenName } from '../../types/navigation';

type ProfileScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function ProfileScreen({ navigate }: ProfileScreenProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  const { data: profile } = useQuery({
    queryKey: ['profile', DEFAULT_PROFILE_ID],
    queryFn: () => getProfile(DEFAULT_PROFILE_ID),
    staleTime: 1000 * 60 * 5,
  });
  const displayProfile = profile ?? MOCK_PROFILE;

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 600 });
    translateY.value = withTiming(0, {
      duration: 600,
      easing: Easing.out(Easing.back(1.5)),
    });
  }, [opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const { age, formattedBirthDate } = useMemo(() => {
    const birth = new Date(displayProfile.birthDate);
    const now = new Date();
    let ageValue = now.getFullYear() - birth.getFullYear();
    const hasBirthdayPassed =
      now.getMonth() > birth.getMonth() ||
      (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());

    if (!hasBirthdayPassed) {
      ageValue -= 1;
    }

    return {
      age: ageValue,
      formattedBirthDate: displayProfile.birthDate.replace(/-/g, '.'),
    };
  }, [displayProfile.birthDate]);

  return (
    <View className="flex-1 bg-background-base">
      <Animated.View className="flex-1" style={animatedStyle}>
        {/* Profile Representative Card */}
        <View className="mb-6 px-6 pt-12">
          <View className="rounded-[40px] border border-black/5 bg-white p-8 shadow-sm">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <ProfileAvatar />
                <View className="ml-5">
                  <View className="flex-row items-center">
                    <Text className="font-extrabold text-3xl text-black">
                      {displayProfile.name}
                    </Text>
                    <Text
                      className={`ml-1 font-extrabold text-2xl ${
                        displayProfile.gender === 'FEMALE'
                          ? 'text-error'
                          : 'text-info'
                      }`}
                    >
                      {getGenderIcon(displayProfile.gender)}
                    </Text>
                  </View>
                  <Text className="mt-1 font-bold text-lg text-black/60">
                    {age}세 ({formattedBirthDate}.)
                  </Text>
                </View>
              </View>
              <View className="h-12 w-12 items-center justify-center rounded-full bg-background-base">
                <Text className="font-light text-2xl text-black/40">↕</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Menu Section */}
        <View className="flex-1 pt-2">
          <View className="mb-6">
            <MyPageMenuItem
              label="리포트 보기"
              onPress={() => navigate('Report')}
              showChevron
            />
            <MyPageMenuItem
              label="설정"
              onPress={() => navigate('Settings')}
              showChevron
            />
          </View>

          <View className="mt-auto pb-10">
            <MyPageMenuItem label="로그아웃" onPress={() => {}} destructive />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

function getGenderIcon(gender: 'MALE' | 'FEMALE' | null) {
  if (gender === 'FEMALE') {
    return '♀';
  }
  if (gender === 'MALE') {
    return '♂';
  }
  return '';
}

export default ProfileScreen;
