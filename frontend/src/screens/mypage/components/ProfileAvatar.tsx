import { View } from 'react-native';

type ProfileAvatarProps = {
  sizeClassName?: string;
};

function ProfileAvatar({ sizeClassName = 'h-28 w-28' }: ProfileAvatarProps) {
  return (
    <View className="relative">
      {/* Subtle outer shadow layer */}
      <View
        className={`${sizeClassName} absolute -bottom-1 left-0 rounded-full bg-black/5`}
      />

      <View
        accessibilityLabel="아이 프로필 캐릭터"
        accessibilityRole="image"
        className={`${sizeClassName} overflow-hidden rounded-full border-4 border-white bg-primary shadow-sm`}
      >
        <View className="absolute bottom-3 right-3 flex-row items-end -rotate-12">
          {/* Eye with depth */}
          <View className="h-10 w-10 items-center justify-end rounded-full bg-white shadow-sm pb-2">
            <View className="h-3.5 w-3.5 rounded-full bg-zinc-900" />
          </View>
          <View className="-ml-2 h-10 w-10 items-center justify-end rounded-full bg-white shadow-sm pb-3">
            <View className="h-3.5 w-3.5 rounded-full bg-zinc-900" />
          </View>
        </View>
      </View>
    </View>
  );
}

export default ProfileAvatar;
