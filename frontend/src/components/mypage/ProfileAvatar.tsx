import { View } from 'react-native';
import Face1Icon from '../../assets/icons/profile/face1.svg';
import Face2Icon from '../../assets/icons/profile/face2.svg';
import Face3Icon from '../../assets/icons/profile/face3.svg';

type ProfileAvatarProps = {
  colorTone?: 'blue' | 'yellow' | 'pink' | 'green';
  sizeClassName?: string;
};

function ProfileAvatar({
  colorTone = 'yellow',
  sizeClassName = 'h-28 w-28',
}: ProfileAvatarProps) {
  return (
    <View className="relative">
      {/* Subtle outer shadow layer */}
      <View
        className={`${sizeClassName} absolute -bottom-1 left-0 rounded-full bg-black/5`}
      />

      <View
        accessibilityLabel="아이 프로필 캐릭터"
        accessibilityRole="image"
        className={`${sizeClassName} items-center justify-center overflow-hidden rounded-full border-4 border-white ${PROFILE_BG_CLASS[colorTone]} shadow-sm`}
      >
        <FaceIcon colorTone={colorTone} />
      </View>
    </View>
  );
}

const PROFILE_BG_CLASS: Record<'blue' | 'yellow' | 'pink' | 'green', string> = {
  blue: 'bg-profile-blue',
  yellow: 'bg-profile-yellow',
  pink: 'bg-profile-pink',
  green: 'bg-profile-green',
};

function FaceIcon({
  colorTone,
}: {
  colorTone: 'blue' | 'yellow' | 'pink' | 'green';
}) {
  switch (colorTone) {
    case 'blue':
      return <Face1Icon height={48} width={78} />;
    case 'yellow':
      return <Face2Icon height={58} width={78} />;
    case 'pink':
      return <Face3Icon height={58} width={78} />;
    case 'green':
      return <Face1Icon height={48} width={78} />;
    default:
      return <Face1Icon height={48} width={78} />;
  }
}

export default ProfileAvatar;
