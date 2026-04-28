import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert, Pressable, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { withdrawAccount } from '../../api/profile/withdrawAccount';
import MyPageMenuItem from '../../components/mypage/MyPageMenuItem';
import PinEditModal from '../../components/mypage/PinEditModal';
import SettingToggle from '../../components/mypage/SettingToggle';
import WithdrawModal from '../../components/mypage/WithdrawModal';
import { usePinModalStore } from '../../store/usePinModalStore';
import type { ScreenName } from '../../types/navigation';

type SettingsScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function SettingsScreen({ navigate }: SettingsScreenProps) {
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(true);
  const [isWithdrawModalVisible, setIsWithdrawModalVisible] = useState(false);
  const openPinModalStore = usePinModalStore((state) => state.open);
  const closePinModalStore = usePinModalStore((state) => state.close);
  const setPinModalErrorMessage = usePinModalStore(
    (state) => state.setErrorMessage,
  );

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(15);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 500 });
    translateY.value = withTiming(0, {
      duration: 500,
      easing: Easing.out(Easing.quad),
    });
  }, [opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const pinMutation = useMutation({
    mutationFn: async (_variables: { currentPin: string; nextPin: string }) => {
      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 250);
      });
    },
    onError: (error) => {
      setPinModalErrorMessage(
        error instanceof Error
          ? error.message
          : 'PIN 번호를 수정하지 못했어요.',
      );
    },
    onSuccess: () => {
      setPinModalErrorMessage(null);
      closePinModalStore();
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: withdrawAccount,
    onSuccess: () => {
      setIsWithdrawModalVisible(false);
      Alert.alert('알림', '회원 탈퇴가 완료되었습니다.', [
        { text: '확인', onPress: () => navigate('Login') },
      ]);
    },
    onError: (error) => {
      Alert.alert(
        '오류',
        error instanceof Error
          ? error.message
          : '탈퇴 처리 중 오류가 발생했습니다.',
      );
    },
  });

  const openPinModal = () => {
    pinMutation.reset();
    openPinModalStore();
  };

  return (
    <View className="flex-1 bg-background-base">
      <View className="border-b border-black/5 bg-white px-6 py-4">
        <View className="flex-row items-center justify-between">
          <Pressable
            accessibilityLabel="마이페이지로 돌아가기"
            accessibilityRole="button"
            className="h-12 w-12 items-start justify-center"
            hitSlop={12}
            onPress={() => navigate('Profile')}
          >
            <Text className="font-light text-4xl leading-10 text-black/40">
              ‹
            </Text>
          </Pressable>
          <Text className="font-extrabold text-2xl text-black">설정</Text>
          <View className="h-12 w-12" />
        </View>
      </View>

      <Animated.ScrollView
        className="flex-1 pt-6"
        showsVerticalScrollIndicator={false}
        style={animatedStyle}
      >
        <SettingsSection title="일반">
          <View className="min-h-16 flex-row items-center justify-between px-6 py-5">
            <Text className="font-bold text-lg text-black">앱 알림</Text>
            <SettingToggle
              value={isNotificationEnabled}
              onValueChange={setIsNotificationEnabled}
            />
          </View>
        </SettingsSection>

        <SettingsSection title="계정 관리">
          <MyPageMenuItem
            label="PIN 번호 수정"
            onPress={openPinModal}
            showChevron
          />
          <MyPageMenuItem
            label="회원 탈퇴"
            onPress={() => setIsWithdrawModalVisible(true)}
            destructive
            showChevron
          />
        </SettingsSection>

        <SettingsSection title="서비스 정보">
          <View className="min-h-16 flex-row items-center justify-between px-8 py-5">
            <Text className="font-bold text-lg text-black">앱 버전</Text>
            <Text className="font-bold text-lg text-black/40">v 1.0.0</Text>
          </View>
        </SettingsSection>

        <View className="h-20" />
      </Animated.ScrollView>

      <PinEditModal
        isSaving={pinMutation.isPending}
        onSubmit={(currentPin, nextPin) =>
          pinMutation.mutateAsync({ currentPin, nextPin })
        }
      />

      <WithdrawModal
        visible={isWithdrawModalVisible}
        isDeleting={withdrawMutation.isPending}
        onClose={() => setIsWithdrawModalVisible(false)}
        onConfirm={() => withdrawMutation.mutateAsync()}
      />
    </View>
  );
}

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View className="mb-8">
      <Text className="mb-3 px-8 font-bold text-lg text-black/30">{title}</Text>
      <View>{children}</View>
    </View>
  );
}

export default SettingsScreen;
