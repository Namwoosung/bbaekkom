import { useMutation, useQuery } from '@tanstack/react-query';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import Face1Icon from '../assets/icons/face/face1.svg';
import Face2Icon from '../assets/icons/face/face2.svg';
import Face3Icon from '../assets/icons/face/face3.svg';
import profileClient from '../features/profiles/profileClient';
import type { ProfileSummary } from '../features/profiles/types';
import type { ScreenName } from '../types/navigation';

type ProfileSelectScreenProps = {
  navigate: (screen: ScreenName) => void;
};

export default function ProfileSelectScreen({ navigate }: ProfileSelectScreenProps) {
  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ['profiles'],
    queryFn: profileClient.getProfiles,
  });

  const { mutate: selectProfile, isPending: isSelecting } = useMutation({
    mutationFn: profileClient.selectProfile,
    onSuccess: () => {
      // TODO: 인증/인가 및 선택 프로필 전역 상태 연결 후 서버 응답으로 사용자 컨텍스트 갱신
      navigate('Home');
    },
  });

  return (
    <View className="relative flex-1 bg-background-base px-6 pt-8 pb-6">
      <View className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#FFF0E0] opacity-60" />
      <View className="absolute -right-20 top-1/4 h-48 w-48 rounded-full bg-[#E5F4FF] opacity-60" />
      <View className="absolute -left-12 bottom-1/4 h-40 w-40 rounded-full bg-[#F3E8FF] opacity-60" />

      <View className="items-center">
        <Text className="px-6 text-center font-bold text-xl text-black">
          빼곰을 시작할 아이는 누구인가요?
        </Text>

        <Image
          source={require('../assets/images/logo.png')}
          className="mt-3 h-56 w-56"
          resizeMode="contain"
        />
      </View>

      <ScrollView
        className="mt-10 flex-1"
        contentContainerClassName="pb-6"
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View className="rounded-3xl bg-white p-6">
            <Text className="font-bold text-base text-black">프로필을 불러오는 중이에요...</Text>
          </View>
        ) : (
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {profiles.map((profile, index) => (
              <ProfileCard
                key={profile.profileId}
                profile={profile}
                colorTone={getCardTone(index)}
                disabled={isSelecting}
                onPress={() => selectProfile(profile.profileId)}
              />
            ))}

            <Pressable
              accessibilityRole="button"
              className="h-40 w-[48%] items-center justify-center rounded-2xl bg-white"
              onPress={() => {
                // TODO: 프로필 생성 화면/플로우 연결 (POST /api/v1/profiles)
              }}
            >
              <View className="h-12 w-12 items-center justify-center rounded-full border border-zinc-300">
                <Text className="-mt-1 font-regular text-4xl text-zinc-300">+</Text>
              </View>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function ProfileCard({
  profile,
  onPress,
  disabled,
  colorTone,
}: {
  profile: ProfileSummary;
  onPress: () => void;
  disabled: boolean;
  colorTone: 'blue' | 'yellow' | 'pink' | 'green';
}) {
  const ageInMonths = getAgeInMonths(profile.birthDate);
  const selectedLabel = profile.lastSelectedAt ? '최근 선택됨' : '';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`h-40 w-[48%] rounded-2xl p-4 ${CARD_BG_CLASS[colorTone]} ${
        disabled ? 'opacity-60' : 'opacity-100'
      }`}
      disabled={disabled}
      onPress={onPress}
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-bold text-xs text-black/70">{selectedLabel}</Text>
      </View>

      <View className="mt-2 flex-1 items-center justify-center">
        <FaceIcon colorTone={colorTone} />
      </View>

      <Text className="font-extrabold text-lg text-black">{profile.name}</Text>
      <View className="mt-1 flex-row items-center justify-between">
        <Text className="font-bold text-xs text-black/70">{`${ageInMonths}개월`}</Text>
      </View>
    </Pressable>
  );
}

const CARD_BG_CLASS: Record<'blue' | 'yellow' | 'pink' | 'green', string> = {
  blue: 'bg-profile-blue',
  yellow: 'bg-profile-yellow',
  pink: 'bg-profile-pink',
  green: 'bg-profile-green',
};

function getCardTone(index: number): 'blue' | 'yellow' | 'pink' | 'green' {
  const tones: Array<'blue' | 'yellow' | 'pink' | 'green'> = ['blue', 'yellow', 'pink', 'green'];
  return tones[index % tones.length];
}

function FaceIcon({ colorTone }: { colorTone: 'blue' | 'yellow' | 'pink' | 'green' }) {
  switch (colorTone) {
    case 'blue':
      return <Face1Icon height={34} width={60} />;
    case 'yellow':
      return <Face2Icon height={38} width={60} />;
    case 'pink':
      return <Face3Icon height={40} width={60} />;
    case 'green':
      return <Face1Icon height={34} width={60} />;
    default:
      return <Face1Icon height={34} width={60} />;
  }
}

function getAgeInMonths(birthDate: string): number {
  const today = new Date();
  const birthday = new Date(birthDate);

  const years = today.getFullYear() - birthday.getFullYear();
  const months = today.getMonth() - birthday.getMonth();
  const dayOffset = today.getDate() < birthday.getDate() ? -1 : 0;

  return Math.max(0, years * 12 + months + dayOffset);
}
