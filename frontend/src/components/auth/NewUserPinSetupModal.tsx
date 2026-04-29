import { useMemo, useRef, useState } from 'react';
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

const PIN_LENGTH = 4;
const PIN_INDICATOR_ITEMS = Array.from(
  { length: PIN_LENGTH },
  (_, index) => index,
);

type NewUserPinSetupModalProps = {
  visible: boolean;
  isSaving: boolean;
  errorMessage: string;
  onSubmit: (pin: string) => Promise<void>;
};

function NewUserPinSetupModal({
  visible,
  isSaving,
  errorMessage,
  onSubmit,
}: NewUserPinSetupModalProps) {
  const [pin, setPin] = useState('');
  const [isTouched, setIsTouched] = useState(false);
  const inputRef = useRef<TextInput | null>(null);

  const pinError = useMemo(() => {
    if (!isTouched) {
      return '';
    }

    if (!pin) {
      return 'PIN 번호를 입력해주세요.';
    }

    if (pin.length !== PIN_LENGTH) {
      return 'PIN은 숫자 4자리로 설정해주세요.';
    }

    return '';
  }, [isTouched, pin]);

  const isValid = pin.length === PIN_LENGTH;

  const handleChangePin = (value: string) => {
    setPin(value.replace(/\D/g, '').slice(0, PIN_LENGTH));
  };

  const handleSubmit = async () => {
    setIsTouched(true);

    if (!isValid) {
      return;
    }

    await onSubmit(pin);
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => undefined}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 items-center justify-center bg-black/40 px-6"
      >
        <View className="w-full rounded-[32px] border border-black/5 bg-white p-6 shadow-2xl">
          <View className="mb-6 items-center">
            <Text className="mb-3 rounded-full bg-background-yellow px-4 py-2 font-extrabold text-sm text-primary">
              필수 설정 2/2
            </Text>
            <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-background-yellow">
              <Text className="text-4xl">🔐</Text>
            </View>
            <Text className="text-center font-extrabold text-2xl text-black">
              보호자 PIN을 설정해요
            </Text>
            <Text className="mt-3 text-center font-bold text-base leading-6 text-black/50">
              설정과 보호자 메뉴를 안전하게 지킬 4자리 숫자를 정해주세요.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            className="mb-5 items-center rounded-3xl bg-background-base px-5 py-5"
            onPress={() => inputRef.current?.focus()}
          >
            <View className="mb-4 flex-row gap-3">
              {PIN_INDICATOR_ITEMS.map((index) => (
                <View
                  key={index}
                  className={`h-4 w-4 rounded-full ${
                    pin.length > index ? 'bg-primary' : 'bg-zinc-200'
                  }`}
                />
              ))}
            </View>
            <Text className="font-bold text-sm text-black/40">
              숫자 4자리를 입력해주세요
            </Text>
            <TextInput
              ref={inputRef}
              className="absolute h-1 w-1 opacity-0"
              keyboardType="number-pad"
              maxLength={PIN_LENGTH}
              onBlur={() => setIsTouched(true)}
              onChangeText={handleChangePin}
              secureTextEntry
              value={pin}
            />
          </Pressable>

          {pinError || errorMessage ? (
            <Text className="mb-4 text-center font-bold text-sm text-error">
              {pinError || errorMessage}
            </Text>
          ) : null}

          <Button
            disabled={!isValid || isSaving}
            label={isSaving ? '저장 중...' : 'PIN 설정 완료'}
            onPress={handleSubmit}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default NewUserPinSetupModal;
