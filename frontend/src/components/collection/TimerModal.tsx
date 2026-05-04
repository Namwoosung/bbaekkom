import { Modal, Pressable, Text, View } from 'react-native';

function TimerModal({
  visible,
  minutes,
  onChangeMinutes,
  onClose,
}: {
  visible: boolean;
  minutes: number;
  onChangeMinutes: (minutes: number) => void;
  onClose: () => void;
}) {
  const decrease = () => onChangeMinutes(Math.max(5, minutes - 5));
  const increase = () => onChangeMinutes(Math.min(60, minutes + 5));

  return (
    <Modal animationType="fade" transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/35 px-8">
        <View className="w-full rounded-3xl bg-white p-6 shadow-sm">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-extrabold text-3xl text-black">타이머</Text>
              <Text className="mt-1 font-bold text-sm text-black/45">
                5분부터 60분까지 고를 수 있어요.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              className="h-9 w-9 items-center justify-center rounded-full bg-background-base"
              onPress={onClose}
            >
              <Text className="font-extrabold text-xl text-black/50">×</Text>
            </Pressable>
          </View>
          <View className="mt-8 rounded-3xl bg-profile-yellow px-4 py-6">
            <View className="flex-row items-center justify-center gap-4">
              <TimerControl label="-" onPress={decrease} />
              <View className="rounded-full bg-white px-8 py-3">
                <Text className="font-extrabold text-3xl text-black">
                  {minutes}분
                </Text>
              </View>
              <TimerControl label="+" onPress={increase} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function TimerControl({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="h-10 w-10 items-center justify-center rounded-full bg-white"
      onPress={onPress}
    >
      <Text className="font-extrabold text-2xl text-black">{label}</Text>
    </Pressable>
  );
}

export default TimerModal;
