import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Dimensions,
  Keyboard,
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
import Button from '../Button';
import {
  getPinModalValidation,
  type PinModalField,
  usePinModalStore,
} from '../../store/usePinModalStore';

type PinEditModalProps = {
  isVerifying: boolean;
  isSaving: boolean;
  onVerify: (currentPin: string) => Promise<void>;
  onSubmit: (nextPin: string) => Promise<void>;
};

function PinEditModal({
  isVerifying,
  isSaving,
  onVerify,
  onSubmit,
}: PinEditModalProps) {
  const [step, setStep] = useState<'verify' | 'update'>('verify');
  const isOpen = usePinModalStore((state) => state.isOpen);
  const shouldRender = usePinModalStore((state) => state.shouldRender);
  const currentPin = usePinModalStore((state) => state.currentPin);
  const newPin = usePinModalStore((state) => state.newPin);
  const confirmPin = usePinModalStore((state) => state.confirmPin);
  const focusedField = usePinModalStore((state) => state.focusedField);
  const touchedFields = usePinModalStore((state) => state.touchedFields);
  const errorMessage = usePinModalStore((state) => state.errorMessage);
  const close = usePinModalStore((state) => state.close);
  const reset = usePinModalStore((state) => state.reset);
  const setShouldRender = usePinModalStore((state) => state.setShouldRender);
  const setCurrentPin = usePinModalStore((state) => state.setCurrentPin);
  const setNewPin = usePinModalStore((state) => state.setNewPin);
  const setConfirmPin = usePinModalStore((state) => state.setConfirmPin);
  const focusField = usePinModalStore((state) => state.focusField);
  const blurField = usePinModalStore((state) => state.blurField);
  const setFieldTouched = usePinModalStore((state) => state.setFieldTouched);
  const setAllFieldsTouched = usePinModalStore(
    (state) => state.setAllFieldsTouched,
  );
  const setErrorMessage = usePinModalStore((state) => state.setErrorMessage);
  const currentInputRef = useRef<TextInput | null>(null);
  const newInputRef = useRef<TextInput | null>(null);
  const confirmInputRef = useRef<TextInput | null>(null);
  const isKeyboardVisibleRef = useRef(false);
  const isSwitchingFocusRef = useRef(false);
  const maxWindowHeightRef = useRef(Dimensions.get('window').height);

  const translateY = useSharedValue(600);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (isOpen) {
      opacity.value = 0;
      translateY.value = 600;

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
        reset();
        setStep('verify');
      }, 210);

      return () => clearTimeout(timeoutId);
    }
  }, [isOpen, opacity, reset, setShouldRender, translateY]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const validation = useMemo(
    () => getPinModalValidation({ currentPin, newPin, confirmPin }),
    [confirmPin, currentPin, newPin],
  );
  const isCurrentPinValid = !validation.errors.current;
  const isNewPinValid = !validation.errors.new && !validation.errors.confirm;

  const clearFocusedInput = useCallback(() => {
    currentInputRef.current?.blur();
    newInputRef.current?.blur();
    confirmInputRef.current?.blur();
    blurField('current');
    blurField('new');
    blurField('confirm');
  }, [blurField]);

  const resetAndClose = useCallback(() => {
    Keyboard.dismiss();
    clearFocusedInput();
    close();
  }, [clearFocusedInput, close]);

  const blurAllInputs = useCallback(() => {
    currentInputRef.current?.blur();
    newInputRef.current?.blur();
    confirmInputRef.current?.blur();
  }, []);

  const handleRequestClose = useCallback(() => {
    if (isKeyboardVisibleRef.current || focusedField) {
      Keyboard.dismiss();
      clearFocusedInput();
      return;
    }

    resetAndClose();
  }, [clearFocusedInput, focusedField, resetAndClose]);

  const markTouched = (field: PinModalField) => {
    setFieldTouched(field);
  };

  const focusPinField = useCallback(
    (field: PinModalField) => {
      isSwitchingFocusRef.current = true;
      blurAllInputs();
      focusField(field);

      requestAnimationFrame(() => {
        if (field === 'current') {
          currentInputRef.current?.focus();
          return;
        }

        if (field === 'new') {
          newInputRef.current?.focus();
          return;
        }

        confirmInputRef.current?.focus();
      });

      setTimeout(() => {
        isSwitchingFocusRef.current = false;
      }, 120);
    },
    [blurAllInputs, focusField],
  );

  useEffect(() => {
    const keyboardShowSubscription = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        isKeyboardVisibleRef.current = true;
      },
    );
    const keyboardHideSubscription = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        isKeyboardVisibleRef.current = false;
        if (isSwitchingFocusRef.current) {
          return;
        }
        clearFocusedInput();
      },
    );

    return () => {
      keyboardShowSubscription.remove();
      keyboardHideSubscription.remove();
    };
  }, [clearFocusedInput]);

  useEffect(() => {
    const dimensionsSubscription = Dimensions.addEventListener(
      'change',
      ({ window }) => {
        maxWindowHeightRef.current = Math.max(
          maxWindowHeightRef.current,
          window.height,
        );

        const isKeyboardLikelyVisible =
          window.height < maxWindowHeightRef.current - 80;

        isKeyboardVisibleRef.current = isKeyboardLikelyVisible;

        if (isKeyboardLikelyVisible || isSwitchingFocusRef.current) {
          return;
        }

        clearFocusedInput();
      },
    );

    return () => {
      dimensionsSubscription.remove();
    };
  }, [clearFocusedInput]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !shouldRender) {
      return;
    }

    const backSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (isKeyboardVisibleRef.current || focusedField) {
          Keyboard.dismiss();
          clearFocusedInput();
          return true;
        }

        resetAndClose();
        return true;
      },
    );

    return () => {
      backSubscription.remove();
    };
  }, [clearFocusedInput, focusedField, resetAndClose, shouldRender]);

  const handleVerify = async () => {
    if (!isCurrentPinValid) {
      setFieldTouched('current');
      setErrorMessage('현재 PIN을 다시 확인해 주세요.');
      return;
    }

    setErrorMessage(null);

    try {
      await onVerify(currentPin);
      setStep('update');
      requestAnimationFrame(() => focusPinField('new'));
    } catch {
      // Parent mutation owns the API error message
    }
  };

  const handleSubmit = async () => {
    if (!isNewPinValid) {
      setAllFieldsTouched();
      setErrorMessage('새 PIN 정보를 다시 확인해 주세요.');
      return;
    }

    setErrorMessage(null);

    try {
      await onSubmit(newPin);
    } catch {
      // Parent mutation owns the API error message
    }
  };

  return (
    <Modal
      onRequestClose={handleRequestClose}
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
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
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
              <View className="h-14 w-14 overflow-hidden rounded-full border-4 border-white bg-primary shadow-sm">
                <View className="absolute bottom-1 right-2 -rotate-6 flex-row items-end">
                  <View className="h-5 w-5 items-center justify-end rounded-full bg-white pb-0.5 shadow-sm">
                    <View className="h-1.5 w-1.5 rounded-full bg-zinc-900" />
                  </View>
                  <View className="-ml-1.5 h-5 w-5 items-center justify-end rounded-full bg-white pb-1 shadow-sm">
                    <View className="h-1.5 w-1.5 rounded-full bg-zinc-900" />
                  </View>
                </View>
              </View>
            </View>

            <View className="rounded-[32px] border border-black/5 bg-white p-8 shadow-sm">
              <View className="mb-6 flex-row items-start justify-between">
                <View className="flex-1">
                  <Text className="font-extrabold text-2xl text-black">
                    {step === 'verify' ? '현재 PIN 확인' : '새 PIN 설정'}
                  </Text>
                  <Text className="mt-1 font-bold text-base leading-6 text-black/50">
                    {step === 'verify'
                      ? '사용 중인 PIN을 먼저 확인할게요.'
                      : '앞으로 사용할 새 PIN을 입력해 주세요.'}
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
                {step === 'verify' ? (
                  <ModernPinInput
                    label="현재 PIN"
                    inputRef={currentInputRef}
                    value={currentPin}
                    onChangeText={(value) => {
                      setCurrentPin(value);
                      markTouched('current');
                    }}
                    placeholder="현재 PIN 4자리"
                    isActive={focusedField === 'current'}
                    errorMessage={
                      touchedFields.current ? validation.errors.current : null
                    }
                    onBlur={() => {
                      blurField('current');
                      markTouched('current');
                    }}
                    onFocus={() => focusField('current')}
                    onPress={() => focusPinField('current')}
                  />
                ) : (
                  <>
                    <ModernPinInput
                      label="새 PIN"
                      inputRef={newInputRef}
                      value={newPin}
                      onChangeText={(value) => {
                        setNewPin(value);
                        markTouched('new');
                      }}
                      placeholder="새 PIN 4자리"
                      isActive={focusedField === 'new'}
                      errorMessage={
                        touchedFields.new ? validation.errors.new : null
                      }
                      onBlur={() => {
                        blurField('new');
                        markTouched('new');
                      }}
                      onFocus={() => focusField('new')}
                      onPress={() => focusPinField('new')}
                    />
                    <ModernPinInput
                      label="새 PIN 확인"
                      inputRef={confirmInputRef}
                      value={confirmPin}
                      onChangeText={(value) => {
                        setConfirmPin(value);
                        markTouched('confirm');
                      }}
                      placeholder="한 번 더 입력"
                      isActive={focusedField === 'confirm'}
                      errorMessage={
                        touchedFields.confirm
                          ? validation.errors.confirm
                          : null
                      }
                      onBlur={() => {
                        blurField('confirm');
                        markTouched('confirm');
                      }}
                      onFocus={() => focusField('confirm')}
                      onPress={() => focusPinField('confirm')}
                    />
                  </>
                )}
              </View>

              {errorMessage ? (
                <View className="mt-4 rounded-2xl border border-error/10 bg-error/5 p-4">
                  <Text className="text-center font-bold text-sm text-error">
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              <View className="mt-8">
                <Button
                  disabled={
                    step === 'verify'
                      ? !isCurrentPinValid || isVerifying
                      : !isNewPinValid || isSaving
                  }
                  label={
                    step === 'verify'
                      ? isVerifying
                        ? '확인 중'
                        : 'PIN 확인'
                      : isSaving
                        ? '저장 중'
                        : '저장하기'
                  }
                  onPress={step === 'verify' ? handleVerify : handleSubmit}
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
  inputRef,
  value,
  onChangeText,
  placeholder,
  isActive,
  errorMessage,
  onBlur,
  onFocus,
  onPress,
}: {
  label: string;
  inputRef: React.RefObject<TextInput | null>;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  isActive: boolean;
  errorMessage: string | null;
  onBlur: () => void;
  onFocus: () => void;
  onPress: () => void;
}) {
  const focusInput = () => {
    onPress();
  };

  return (
    <Pressable onPress={focusInput}>
      <View className="relative rounded-xl border-2 border-black/5 bg-background-base px-5 py-2.5">
        <Text className="mb-0.5 font-bold text-[10px] uppercase tracking-widest text-black/30">
          {label}
        </Text>
        <TextInput
          ref={inputRef}
          className="h-8 p-0 font-extrabold text-lg text-black"
          keyboardType="number-pad"
          maxLength={4}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#D1D1D6"
          secureTextEntry
          onFocus={onFocus}
          onBlur={onBlur}
        />
        {isActive ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 rounded-xl border-2 border-primary bg-transparent"
          />
        ) : null}
        {!isActive && errorMessage ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 rounded-xl border-2 border-error bg-transparent"
          />
        ) : null}
      </View>
      {errorMessage ? (
        <Text className="mt-2 px-2 font-bold text-xs text-error">
          {errorMessage}
        </Text>
      ) : null}
    </Pressable>
  );
}

export default PinEditModal;
