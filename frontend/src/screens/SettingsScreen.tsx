import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import type { ScreenName } from '../types/navigation';
import { updatePin, verifyPin } from '../utils/api';
import MyPageMenuItem from './mypage/components/MyPageMenuItem';
import PinEditModal from './mypage/components/PinEditModal';
import SettingToggle from './mypage/components/SettingToggle';

type SettingsScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function SettingsScreen({ navigate }: SettingsScreenProps) {
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(true);
  const [isPinModalVisible, setIsPinModalVisible] = useState(false);
  const [pinErrorMessage, setPinErrorMessage] = useState<string | null>(null);

  const pinMutation = useMutation({
    mutationFn: async ({
      currentPin,
      nextPin,
    }: {
      currentPin: string;
      nextPin: string;
    }) => {
      await verifyPin(currentPin);
      await updatePin(nextPin);
    },
    onError: error => {
      setPinErrorMessage(
        error instanceof Error
          ? error.message
          : 'PIN 번호를 수정하지 못했어요.',
      );
    },
    onSuccess: () => {
      setPinErrorMessage(null);
      setIsPinModalVisible(false);
    },
  });

  const openPinModal = () => {
    setPinErrorMessage(null);
    pinMutation.reset();
    setIsPinModalVisible(true);
  };

  return (
    <View className="flex-1 bg-background-base">
      <View className="bg-white px-6 py-4">
        <View className="flex-row items-center justify-between">
          <Pressable
            accessibilityLabel="마이페이지로 돌아가기"
            accessibilityRole="button"
            className="h-12 w-12 items-start justify-center"
            hitSlop={8}
            onPress={() => navigate('Profile')}
          >
            <Text className="font-light text-4xl leading-10 text-black">‹</Text>
          </Pressable>
          <Text className="font-extrabold text-2xl text-black">설정</Text>
          <View className="h-12 w-12" />
        </View>
      </View>

      <View className="bg-white px-8 pb-8 pt-6">
        <Text className="mb-5 font-bold text-lg text-black/45">설정</Text>
        <View className="flex-row items-center justify-between">
          <Text className="font-bold text-lg text-black">앱 알림</Text>
          <SettingToggle
            value={isNotificationEnabled}
            onValueChange={setIsNotificationEnabled}
          />
        </View>
      </View>

      <View className="h-3 bg-background-base" />

      <View className="bg-white py-8">
        <Text className="mb-3 px-8 font-bold text-lg text-black/45">계정</Text>
        <MyPageMenuItem label="PIN 번호 수정" onPress={openPinModal} showChevron />
        <MyPageMenuItem label="회원 탈퇴" onPress={() => {}} showChevron />
      </View>

      <View className="h-3 bg-background-base" />

      <View className="bg-white py-8">
        <Text className="mb-3 px-8 font-bold text-lg text-black/45">정보</Text>
        <View className="min-h-16 flex-row items-center justify-between px-8 py-5">
          <Text className="font-bold text-lg text-black">앱 버전</Text>
          <Text className="font-bold text-lg text-black/50">v 1.0</Text>
        </View>
      </View>
      <PinEditModal
        errorMessage={pinErrorMessage}
        isSaving={pinMutation.isPending}
        onClose={() => setIsPinModalVisible(false)}
        onSubmit={(currentPin, nextPin) =>
          pinMutation.mutateAsync({ currentPin, nextPin })
        }
        visible={isPinModalVisible}
      />
    </View>
  );
}

export default SettingsScreen;
