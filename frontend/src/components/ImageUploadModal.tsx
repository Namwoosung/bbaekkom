import { Modal, Pressable, Text, View } from 'react-native';

type ImageUploadModalProps = {
  visible: boolean;
  onCameraPress: () => void;
  onClose: () => void;
  onUploadPress: () => void;
};

function ImageUploadModal({
  visible,
  onCameraPress,
  onClose,
  onUploadPress,
}: ImageUploadModalProps) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <Pressable
        accessibilityLabel="모달 닫기"
        accessibilityRole="button"
        className="flex-1 justify-center bg-black/30 px-6"
        onPress={onClose}
      >
        <Pressable className="rounded-3xl bg-background-base px-9 pb-16 pt-16">
          <View className="gap-8">
            <ModalActionButton label="촬영하기" onPress={onCameraPress} />
            <ModalActionButton label="이미지 업로드" onPress={onUploadPress} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ModalActionButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => (
        <View
          className={`items-center rounded-3xl px-8 py-8 ${
            pressed ? 'bg-button-yellowPressed' : 'bg-primary'
          }`}
        >
          <Text className="font-extrabold text-2xl text-black">{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export default ImageUploadModal;
