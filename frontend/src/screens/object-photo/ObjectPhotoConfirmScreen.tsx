import { Image, Pressable, Text, View } from 'react-native';
import { useImageUploadModalStore } from '../../store/useImageUploadModalStore';
import { useObjectPhotoStore } from '../../store/useObjectPhotoStore';
import type { ScreenName } from '../../types/navigation';

type ObjectPhotoConfirmScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function ObjectPhotoConfirmScreen({ navigate }: ObjectPhotoConfirmScreenProps) {
  const openImageUploadModal = useImageUploadModalStore((state) => state.open);
  const selectedImage = useObjectPhotoStore((state) => state.selectedImage);

  return (
    <View className="flex-1 bg-background-base px-4 py-8">
      <View className="mt-4 flex-1 bg-white">
        <View className="flex-1 bg-background-base p-9">
          {selectedImage?.uri ? (
            <Image
              accessibilityRole="image"
              className="h-full w-full"
              resizeMode="contain"
              source={{ uri: selectedImage.uri }}
            />
          ) : (
            <View className="h-full w-full items-center justify-center">
              <Text className="font-bold text-lg text-black/50">
                선택한 사진이 없어요
              </Text>
            </View>
          )}
        </View>

        <View className="px-8 py-9">
          <Text className="text-center font-extrabold text-lg text-black">
            이대로 친구를 불러볼까?
          </Text>

          <View className="mt-8 gap-5">
            <ConfirmActionButton
              label="다시 업로드"
              onPress={openImageUploadModal}
              variant="muted"
            />
            <ConfirmActionButton
              label="완료"
              onPress={() => navigate('Home')}
              variant="primary"
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function ConfirmActionButton({
  label,
  onPress,
  variant,
}: {
  label: string;
  onPress: () => void;
  variant: 'muted' | 'primary';
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => (
        <View
          className={`items-center rounded-xl py-4 ${
            variant === 'primary'
              ? pressed
                ? 'bg-button-yellowPressed'
                : 'bg-primary'
              : pressed
                ? 'bg-zinc-400'
                : 'bg-zinc-300'
          }`}
        >
          <Text className="font-extrabold text-base text-black">{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export default ObjectPhotoConfirmScreen;
