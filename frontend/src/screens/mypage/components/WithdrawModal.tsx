import React, { useState, useEffect } from 'react';
import {
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Button from '../../../components/Button';

type WithdrawModalProps = {
  visible: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

function WithdrawModal({
  visible,
  isDeleting,
  onClose,
  onConfirm,
}: WithdrawModalProps) {
  const [shouldRender, setShouldRender] = useState(visible);

  const translateY = useSharedValue(600);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setShouldRender(true);
      opacity.value = withTiming(1, { duration: 220 });
      translateY.value = withTiming(0, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      opacity.value = withTiming(0, { duration: 180 });
      translateY.value = withTiming(600, {
        duration: 200,
        easing: Easing.in(Easing.quad),
      });

      const timeoutId = setTimeout(() => {
        setShouldRender(false);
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

  return (
    <Modal
      onRequestClose={onClose}
      transparent
      visible={shouldRender}
    >
      <View className="flex-1 justify-end">
        <Animated.View
          className="absolute inset-0 bg-black/40"
          style={backdropStyle}
        >
          <Pressable className="flex-1" onPress={onClose} />
        </Animated.View>

        <Animated.View
          className="rounded-t-[40px] bg-background-base px-6 pb-12 pt-4 shadow-2xl"
          style={sheetStyle}
        >
          {/* Handle */}
          <View className="mb-8 items-center">
            <View className="h-1.5 w-12 rounded-full bg-zinc-200" />
          </View>

          {/* Sad Character Peeking (Decorative) */}
          <View className="absolute -top-12 left-10 flex-row items-end">
            <View className="h-14 w-14 rounded-full bg-zinc-400 border-4 border-white shadow-sm overflow-hidden">
              <View className="absolute bottom-1 right-2 flex-row items-end -rotate-6">
                <View className="h-5 w-5 rounded-full bg-white items-center justify-end pb-0.5 shadow-sm">
                  {/* Sad eye */}
                  <View className="h-0.5 w-2 bg-zinc-900 rounded-full mb-1" />
                </View>
                <View className="-ml-1.5 h-5 w-5 rounded-full bg-white items-center justify-end pb-1 shadow-sm">
                  <View className="h-0.5 w-2 bg-zinc-900 rounded-full mb-0.5" />
                </View>
              </View>
            </View>
          </View>

          <View className="rounded-[40px] bg-white p-8 shadow-sm border border-black/5">
            <View className="mb-6 items-center">
              <Text className="font-extrabold text-2xl text-black text-center">
                정말 탈퇴하시겠습니까?
              </Text>
              <Text className="mt-3 font-bold text-base leading-6 text-black/40 text-center">
                회원 탈퇴 시 모든 프로필 정보와 기록이{"\n"}
                삭제되며 다시 복구할 수 없어요.
              </Text>
            </View>

            <View className="mt-8 gap-3">
              <Pressable
                accessibilityRole="button"
                className={`items-center rounded-2xl py-5 bg-error shadow-sm ${isDeleting ? 'opacity-50' : ''}`}
                onPress={onConfirm}
                disabled={isDeleting}
              >
                <Text className="font-extrabold text-lg text-white">
                  {isDeleting ? '탈퇴 처리 중...' : '네, 탈퇴할게요'}
                </Text>
              </Pressable>
              
              <Pressable
                accessibilityRole="button"
                className="items-center rounded-2xl py-5 bg-background-base"
                onPress={onClose}
              >
                <Text className="font-extrabold text-lg text-black/60">
                  아니요, 계속 이용할게요
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default WithdrawModal;
