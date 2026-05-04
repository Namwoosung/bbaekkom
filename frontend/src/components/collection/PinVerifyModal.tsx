import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import Button from '../Button';

function PinVerifyModal({
  errorMessage,
  isVerifying,
  onChangePin,
  onClose,
  onSubmit,
  pin,
  visible,
}: {
  errorMessage: string;
  isVerifying: boolean;
  onChangePin: (pin: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  pin: string;
  visible: boolean;
}) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput | null>(null);
  const isPinComplete = pin.length === 4;
  const hasError = Boolean(errorMessage);

  const focusInput = () => {
    inputRef.current?.focus();
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center bg-black/40 px-6">
          <Pressable className="absolute inset-0" onPress={onClose} />

          <View className="w-11/12 rounded-[32px] border border-black/5 bg-white p-8 shadow-sm">
            <View className="mb-6 flex-row items-start justify-between">
              <View className="flex-1">
                <Text className="font-extrabold text-2xl text-black">
                  현재 PIN 확인
                </Text>
                <Text className="mt-1 font-bold text-base leading-6 text-black/50">
                  사용 중인 PIN을 먼저 확인할게요.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="PIN 확인 닫기"
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full bg-background-base"
                onPress={onClose}
              >
                <Text className="font-bold text-xl text-black/40">×</Text>
              </Pressable>
            </View>

            <Pressable onPress={focusInput}>
              <View className="relative rounded-xl border-2 border-black/5 bg-background-base px-5 py-2.5">
                <Text className="mb-0.5 font-bold text-[10px] uppercase tracking-widest text-black/30">
                  현재 PIN
                </Text>
                <TextInput
                  ref={inputRef}
                  className="h-8 p-0 font-extrabold text-lg text-black"
                  keyboardType="number-pad"
                  maxLength={4}
                  onBlur={() => setIsFocused(false)}
                  onChangeText={onChangePin}
                  onFocus={() => setIsFocused(true)}
                  placeholder="PIN 4자리"
                  placeholderTextColor="#D1D1D6"
                  secureTextEntry
                  value={pin}
                />
                {isFocused ? (
                  <View
                    pointerEvents="none"
                    className="absolute inset-0 rounded-xl border-2 border-primary bg-transparent"
                  />
                ) : null}
                {!isFocused && hasError ? (
                  <View
                    pointerEvents="none"
                    className="absolute inset-0 rounded-xl border-2 border-error bg-transparent"
                  />
                ) : null}
              </View>
            </Pressable>

            {hasError ? (
              <View className="mt-4 rounded-2xl border border-error/10 bg-error/5 p-4">
                <Text className="text-center font-bold text-sm text-error">
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            <View className="mt-8">
              <Button
                disabled={!isPinComplete || isVerifying}
                label={isVerifying ? '확인 중' : 'PIN 확인'}
                onPress={onSubmit}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default PinVerifyModal;
