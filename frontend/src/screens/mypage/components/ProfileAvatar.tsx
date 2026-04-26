import { View } from 'react-native';

type ProfileAvatarProps = {
  sizeClassName?: string;
};

function ProfileAvatar({ sizeClassName = 'h-28 w-28' }: ProfileAvatarProps) {
  return (
    <View
      accessibilityLabel="아이 프로필 캐릭터"
      accessibilityRole="image"
      className={`${sizeClassName} overflow-hidden rounded-full bg-primary`}
    >
      <View className="absolute bottom-3 right-3 flex-row items-end -rotate-12">
        <View className="h-10 w-10 items-center justify-end rounded-full bg-white pb-2">
          <View className="h-3 w-3 rounded-full bg-black" />
        </View>
        <View className="-ml-2 h-10 w-10 items-center justify-end rounded-full bg-white pb-3">
          <View className="h-3 w-3 rounded-full bg-black" />
        </View>
      </View>
    </View>
  );
}

export default ProfileAvatar;
