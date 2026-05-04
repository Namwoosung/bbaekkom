import { Modal, Pressable, Text, View } from 'react-native';
import Button from '../Button';

type NewUserNotificationModalProps = {
  visible: boolean;
  isSaving: boolean;
  errorMessage: string;
  onEnableAndContinue: () => void;
  onSkip: () => void;
};

function NewUserNotificationModal({
  visible,
  isSaving,
  errorMessage,
  onEnableAndContinue,
  onSkip,
}: NewUserNotificationModalProps) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={() => undefined}
      transparent
      visible={visible}
    >
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <View className="w-full rounded-[32px] border border-black/5 bg-white p-6 shadow-2xl">
          <View className="mb-5 items-center">
            <Text className="mb-3 rounded-full bg-background-blue px-4 py-2 font-extrabold text-sm text-info">
              필수 설정 1/2
            </Text>
            <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-background-blue">
              <Text className="text-4xl">🔔</Text>
            </View>
            <Text className="text-center font-extrabold text-2xl text-black">
              성장 알림을 설정해요
            </Text>
            <Text className="mt-3 text-center font-bold text-base leading-6 text-black/50">
              아이와 사물 친구의 새로운 대화와 리포트 소식을 어떻게 받을지
              정해주세요.
            </Text>
          </View>

          {errorMessage ? (
            <Text className="mb-4 text-center font-bold text-sm text-error">
              {errorMessage}
            </Text>
          ) : null}

          <Button
            disabled={isSaving}
            label={isSaving ? '설정 중...' : '알림 받기'}
            onPress={onEnableAndContinue}
          />

          <Pressable
            accessibilityRole="button"
            className="mt-4 items-center rounded-2xl bg-background-base py-4"
            disabled={isSaving}
            onPress={onSkip}
          >
            <Text className="font-extrabold text-base text-black/45">
              알림 받지 않기
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default NewUserNotificationModal;
