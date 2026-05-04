import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Alert, Pressable, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import type { ApiResponse } from '../../api/api';
import MyPageMenuItem from '../../components/mypage/MyPageMenuItem';
import ProfileAvatar from '../../components/mypage/ProfileAvatar';
import ProfileEditModal from '../../components/mypage/ProfileEditModal';
import { useLogout } from '../../hooks/mypage/useLogout';
import { useProfileDetail } from '../../hooks/mypage/useProfileDetail';
import { useUpdateProfile } from '../../hooks/mypage/useUpdateProfile';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import type {
  ProfileColorTone,
  ProfileScreenProps,
  UpdateProfileRequest,
} from '../../types/mypage';

function ProfileScreen({ navigate }: ProfileScreenProps) {
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editProfileErrorMessage, setEditProfileErrorMessage] = useState<
    string | null
  >(null);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  const {
    data: profiles = [],
    isLoading,
    selectedProfile,
    selectedProfileId,
  } = useSelectedProfile();
  const profileDetailQuery = useProfileDetail(selectedProfileId);
  const logoutMutation = useLogout();
  const updateProfileMutation = useUpdateProfile();
  const profile = profileDetailQuery.data ?? selectedProfile;
  const profileColorTone = useMemo(() => {
    const profileIndex = profiles.findIndex(
      (item) => item.profileId === profile?.profileId,
    );

    return getCardTone(profileIndex >= 0 ? profileIndex : 0);
  }, [profile?.profileId, profiles]);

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

  const { ageInMonths, formattedBirthDate } = useMemo(() => {
    if (!profile) {
      return {
        ageInMonths: 0,
        formattedBirthDate: '-',
      };
    }

    return {
      ageInMonths: getAgeInMonths(profile.birthDate),
      formattedBirthDate: profile.birthDate
        ? profile.birthDate.replace(/-/g, '.')
        : '-',
    };
  }, [profile]);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        navigate('Login');
      },
      onError: (error) => {
        Alert.alert(
          '로그아웃',
          getApiErrorMessage(
            error,
            '로그아웃에 실패했어요. 잠시 후 다시 시도해주세요.',
          ),
        );
      },
    });
  };

  const handleUpdateProfile = async (payload: UpdateProfileRequest) => {
    if (!profile) {
      return;
    }

    setEditProfileErrorMessage(null);

    try {
      await updateProfileMutation.mutateAsync({
        profileId: profile.profileId,
        payload,
      });
      setIsEditModalVisible(false);
    } catch (error) {
      setEditProfileErrorMessage(
        getApiErrorMessage(
          error,
          '프로필 수정에 실패했어요. 잠시 후 다시 시도해주세요.',
        ),
      );
    }
  };

  const handleOpenEditModal = () => {
    setEditProfileErrorMessage(null);
    setIsEditModalVisible(true);
  };

  const handleCloseEditModal = () => {
    setEditProfileErrorMessage(null);
    setIsEditModalVisible(false);
  };

  if (isLoading || (profileDetailQuery.isLoading && !profile)) {
    return (
      <View className="flex-1 items-center justify-center bg-background-base px-6">
        <Text className="text-center font-bold text-base text-black/50">
          프로필 정보를 불러오는 중이에요...
        </Text>
      </View>
    );
  }

  if (profileDetailQuery.isError && !profile) {
    return (
      <View className="flex-1 items-center justify-center bg-background-base px-6">
        <Text className="text-center font-bold text-base text-black/50">
          프로필 정보를 불러오지 못했어요.
        </Text>
        <Text
          className="mt-4 text-center font-bold text-base text-blue-500 underline"
          onPress={() => navigate('ProfileSelect')}
        >
          프로필 선택 화면으로 가기
        </Text>
      </View>
    );
  }

  if (!profile || profiles.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background-base px-6">
        <Text className="text-center font-bold text-base text-black/50">
          등록된 프로필이 없어요.
        </Text>
        <Text
          className="mt-4 text-center font-bold text-base text-blue-500 underline"
          onPress={() => navigate('ProfileSelect')}
        >
          프로필 선택/생성하러 가기
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background-base">
      <Animated.View className="flex-1" style={animatedStyle}>
        {/* Profile Representative Card */}
        <View className="mb-6 px-6 pt-12">
          <View className="rounded-[40px] border border-black/5 bg-white p-8 shadow-sm">
            <View className="flex-row items-center justify-between">
              <Pressable
                accessibilityLabel="프로필 수정 열기"
                accessibilityRole="button"
                className="flex-row items-center"
                onPress={handleOpenEditModal}
              >
                <ProfileAvatar colorTone={profileColorTone} />
                <View className="ml-5">
                  <View className="flex-row items-center">
                    <Text className="font-extrabold text-3xl text-black">
                      {profile.name}
                    </Text>
                    <Text
                      className={`ml-1 font-extrabold text-2xl ${
                        profile.gender === 'FEMALE' ? 'text-error' : 'text-info'
                      }`}
                    >
                      {getGenderIcon(profile.gender)}
                    </Text>
                  </View>
                  <Text className="mt-1 font-bold text-lg text-black/60">
                    {ageInMonths ?? 0}개월 ({formattedBirthDate}.)
                  </Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityLabel="프로필 선택 화면으로 이동"
                accessibilityRole="button"
                className="h-12 w-12 items-center justify-center rounded-full bg-background-base"
                onPress={() => navigate('ProfileSelect')}
              >
                <Text className="font-light text-2xl text-black/40">⇄</Text>
              </Pressable>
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
            <MyPageMenuItem
              label={logoutMutation.isPending ? '로그아웃 중...' : '로그아웃'}
              onPress={logoutMutation.isPending ? undefined : handleLogout}
              destructive
            />
          </View>
        </View>
      </Animated.View>
      <ProfileEditModal
        visible={isEditModalVisible}
        profile={profile}
        isSaving={updateProfileMutation.isPending}
        errorMessage={editProfileErrorMessage}
        onClose={handleCloseEditModal}
        onSubmit={handleUpdateProfile}
      />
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

function getAgeInMonths(birthDate: string | null | undefined) {
  if (!birthDate) {
    return 0;
  }

  const birthday = new Date(birthDate);

  if (Number.isNaN(birthday.getTime())) {
    return 0;
  }

  const today = new Date();
  const years = today.getFullYear() - birthday.getFullYear();
  const months = today.getMonth() - birthday.getMonth();
  const dayOffset = today.getDate() < birthday.getDate() ? -1 : 0;

  return Math.max(0, years * 12 + months + dayOffset);
}

function getCardTone(index: number): ProfileColorTone {
  const tones: ProfileColorTone[] = [
    'blue',
    'yellow',
    'pink',
    'green',
  ];
  return tones[index % tones.length];
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data?.message ?? fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export default ProfileScreen;
