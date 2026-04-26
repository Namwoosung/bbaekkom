import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { ScreenName } from '../types/navigation';
import { fetchProfileInfo, type ProfileInfo } from '../utils/api';
import MyPageMenuItem from './mypage/components/MyPageMenuItem';
import ProfileAvatar from './mypage/components/ProfileAvatar';

type ProfileScreenProps = {
  navigate: (screen: ScreenName) => void;
};

const PROFILE_ID = 1;
const USE_MOCK_PROFILE = true;

const MOCK_PROFILE: ProfileInfo = {
  profileId: PROFILE_ID,
  name: '아이1',
  birthDate: '2024-02-04',
  gender: 'MALE',
  developmentLevel: 3,
  lastSelectedAt: '2026-04-25T18:30:00',
  createdAt: '2026-04-01T09:00:00',
  updatedAt: '2026-04-25T18:30:00',
};

function ProfileScreen({ navigate }: ProfileScreenProps) {
  const {
    data: profile,
  } = useQuery({
    queryKey: ['profile', PROFILE_ID],
    queryFn: () => fetchProfileInfo(PROFILE_ID),
    enabled: !USE_MOCK_PROFILE,
    staleTime: 1000 * 60 * 5,
  });
  const displayProfile = profile ?? MOCK_PROFILE;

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
      <View className="mb-3 bg-white px-8 pb-12 pt-16">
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
              <Text className="mt-1 font-extrabold text-lg text-black">
                {age}세 ({formattedBirthDate}.)
              </Text>
            </View>
          </View>

          <Text className="font-light text-4xl leading-9 text-black">↕</Text>
        </View>
      </View>

      <View className="mb-3 bg-white py-6">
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

      <View className="bg-white py-4">
        <MyPageMenuItem label="로그아웃" onPress={() => {}} />
      </View>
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
