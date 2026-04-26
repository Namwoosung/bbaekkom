import React, { useMemo, useState, useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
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
  const [shouldRender, setShouldRender] = useState(visible);

  const translateY = useSharedValue(600);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      opacity.value = 0;
      translateY.value = 600;
      setShouldRender(true);

      const timeoutId = setTimeout(() => {
        opacity.value = withTiming(1, { duration: 220 });
        translateY.value = withTiming(0, {
          duration: 260,
          easing: Easing.out(Easing.cubic),
        });
      }, 16);

      return () => clearTimeout(timeoutId);
    } else {
      opacity.value = withTiming(0, { duration: 180 });
      translateY.value = withTiming(600, {
        duration: 200,
        easing: Easing.in(Easing.quad),
      });

      const timeoutId = setTimeout(() => {
        setShouldRender(false);
        setCurrentPin('');
        setNextPin('');
        setConfirmPin('');
        setLocalError(null);
      }, 210);

      return () => clearTimeout(timeoutId);
    }
  }, [visible, opacity, translateY]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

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
      // Parent mutation owns the API error message
    }
  };

  return (
    <Modal
      onRequestClose={resetAndClose}
      transparent
      visible={shouldRender}
    >
      <View className="flex-1 justify-end">
        <Animated.View
          className="absolute inset-0 bg-black/40"
          style={backdropStyle}
        >
          <Pressable className="flex-1" onPress={resetAndClose} />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Animated.View
            className="rounded-t-[40px] bg-background-base px-6 pb-12 pt-4 shadow-2xl"
            style={sheetStyle}
          >
            {/* Handle */}
            <View className="mb-6 items-center">
              <View className="h-1.5 w-12 rounded-full bg-zinc-200" />
            </View>

            {/* Character Peeking (Decorative) */}
            <View className="absolute -top-12 left-10 flex-row items-end">
              <View className="h-14 w-14 rounded-full bg-primary border-4 border-white shadow-sm overflow-hidden">
                <View className="absolute bottom-1 right-2 flex-row items-end -rotate-6">
                  <View className="h-5 w-5 rounded-full bg-white items-center justify-end pb-0.5 shadow-sm">
                    <View className="h-1.5 w-1.5 rounded-full bg-zinc-900" />
                  </View>
                  <View className="-ml-1.5 h-5 w-5 rounded-full bg-white items-center justify-end pb-1 shadow-sm">
                    <View className="h-1.5 w-1.5 rounded-full bg-zinc-900" />
                  </View>
                </View>
              </View>
            </View>

            <View className="rounded-[32px] bg-white p-8 shadow-sm border border-black/5">
              <View className="mb-6 flex-row items-start justify-between">
                <View className="flex-1">
                  <Text className="font-extrabold text-2xl text-black">
                    PIN 번호 수정
                  </Text>
                  <Text className="mt-1 font-bold text-base leading-6 text-black/50">
                    현재 PIN을 확인한 뒤 새 PIN으로 바꿔요.
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="PIN 수정 닫기"
                  accessibilityRole="button"
                  className="h-10 w-10 items-center justify-center rounded-full bg-background-base"
                  onPress={resetAndClose}
                >
                  <Text className="font-bold text-xl text-black/40">×</Text>
                </Pressable>
              </View>

              <View className="gap-4">
                <ModernPinInput
                  label="현재 PIN"
                  value={currentPin}
                  onChangeText={setCurrentPin}
                  placeholder="현재 PIN 4자리"
                />
                <ModernPinInput
                  label="새 PIN"
                  value={nextPin}
                  onChangeText={setNextPin}
                  placeholder="새 PIN 4자리"
                />
                <ModernPinInput
                  label="새 PIN 확인"
                  value={confirmPin}
                  onChangeText={setConfirmPin}
                  placeholder="한 번 더 입력"
                />
              </View>

              {localError || errorMessage ? (
                <View className="mt-4 rounded-2xl bg-error/5 p-4 border border-error/10">
                  <Text className="font-bold text-sm text-error text-center">
                    {localError ?? errorMessage}
                  </Text>
                </View>
              ) : null}

              <View className="mt-8">
                <Button
                  disabled={!isReady || isSaving}
                  label={isSaving ? '저장 중' : '변경 완료'}
                  onPress={handleSubmit}
                />
              </View>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function ModernPinInput({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View 
      className={`rounded-xl border-2 px-5 py-2.5 transition-all ${
        isFocused ? 'border-primary bg-white shadow-sm' : 'border-black/5 bg-background-base'
      }`}
    >
      <Text className="mb-0.5 font-bold text-[10px] text-black/30 uppercase tracking-widest">
        {label}
      </Text>
      <TextInput
        className="font-extrabold text-lg text-black h-8 p-0"
        keyboardType="number-pad"
        maxLength={4}
        value={value}
        onChangeText={text => onChangeText(text.replace(/\D/g, ''))}
        placeholder={placeholder}
        placeholderTextColor="#D1D1D6"
        secureTextEntry
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
    </View>
  );
}

export default PinEditModal;
