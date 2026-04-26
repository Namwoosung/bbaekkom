import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import Button from '../../../components/Button';

type PinEditModalProps = {
  visible: boolean;
  isSaving: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (currentPin: string, nextPin: string) => Promise<void>;
};

function PinEditModal({
  visible,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
}: PinEditModalProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [nextPin, setNextPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isReady = useMemo(
    () =>
      currentPin.length === 4 &&
      nextPin.length === 4 &&
      confirmPin.length === 4 &&
      nextPin === confirmPin,
    [confirmPin, currentPin, nextPin],
  );

  const resetAndClose = () => {
    setCurrentPin('');
    setNextPin('');
    setConfirmPin('');
    setLocalError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (nextPin !== confirmPin) {
      setLocalError('새 PIN이 서로 일치하지 않아요.');
      return;
    }

    if (!isReady) {
      setLocalError('PIN은 숫자 4자리로 입력해 주세요.');
      return;
    }

    setLocalError(null);

    try {
      await onSubmit(currentPin, nextPin);
    } catch {
      // Parent mutation owns the API error message shown in this modal.
    }
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={resetAndClose}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/30"
      >
        <View className="rounded-t-3xl bg-background-base px-6 pb-8 pt-4">
          <View className="mb-5 items-center">
            <View className="h-1 w-12 rounded-full bg-background-gray" />
          </View>

          <View className="rounded-3xl bg-white p-6">
            <View className="mb-6 flex-row items-start justify-between">
              <View>
                <Text className="font-extrabold text-2xl text-black">
                  PIN 번호 수정
                </Text>
                <Text className="mt-2 font-bold text-base leading-6 text-black/50">
                  현재 PIN을 확인한 뒤 새 PIN으로 바꿔요.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="PIN 수정 닫기"
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full bg-background-base"
                hitSlop={8}
                onPress={resetAndClose}
              >
                <Text className="font-bold text-xl text-black/50">×</Text>
              </Pressable>
            </View>

            <View className="gap-4">
              <PinInput
                label="현재 PIN"
                value={currentPin}
                onChangeText={setCurrentPin}
              />
              <PinInput
                label="새 PIN"
                value={nextPin}
                onChangeText={setNextPin}
              />
              <PinInput
                label="새 PIN 확인"
                value={confirmPin}
                onChangeText={setConfirmPin}
              />
            </View>

            {localError || errorMessage ? (
              <View className="mt-5 rounded-2xl bg-background-base p-4">
                <Text className="font-bold text-base leading-6 text-error">
                  {localError ?? errorMessage}
                </Text>
              </View>
            ) : null}

            <View className="mt-6 gap-3">
              <Button
                disabled={!isReady || isSaving}
                label={isSaving ? '저장 중' : 'PIN 저장'}
                onPress={handleSubmit}
              />
              <Pressable
                accessibilityRole="button"
                className="items-center rounded-full bg-background-base py-5"
                onPress={resetAndClose}
              >
                <Text className="font-extrabold text-base text-black/60">
                  취소
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function PinInput({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View>
      <Text className="mb-2 font-bold text-base text-black/50">{label}</Text>
      <TextInput
        className="rounded-2xl bg-background-base px-5 py-4 font-extrabold text-2xl text-black"
        keyboardType="number-pad"
        maxLength={4}
        onChangeText={text => onChangeText(text.replace(/\D/g, ''))}
        placeholder="0000"
        placeholderTextColor="#A1A1AA"
        secureTextEntry
        value={value}
      />
    </View>
  );
}

export default PinEditModal;
