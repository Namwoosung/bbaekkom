import { View } from 'react-native';
import Face1Icon from '../../assets/icons/profile/face1.svg';
import Face2Icon from '../../assets/icons/profile/face2.svg';
import Face3Icon from '../../assets/icons/profile/face3.svg';
import type {
  ProfileAvatarProps,
  ProfileColorTone,
  ProfileFaceIconProps,
} from '../../types/mypage';

function ProfileAvatar({
  colorTone = 'yellow',
  faceSize = 'default',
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
        <FaceIcon colorTone={colorTone} faceSize={faceSize} />
      </View>
    </View>
  );
}

const PROFILE_BG_CLASS: Record<ProfileColorTone, string> = {
  blue: 'bg-profile-blue',
  yellow: 'bg-profile-yellow',
  pink: 'bg-profile-pink',
  green: 'bg-profile-green',
};

function FaceIcon({ colorTone, faceSize }: ProfileFaceIconProps) {
  const size = FACE_ICON_SIZE[faceSize];

  switch (colorTone) {
    case 'blue':
      return <Face1Icon height={size.face1.height} width={size.face1.width} />;
    case 'yellow':
      return <Face2Icon height={size.face2.height} width={size.face2.width} />;
    case 'pink':
      return <Face3Icon height={size.face3.height} width={size.face3.width} />;
    case 'green':
      return <Face1Icon height={size.face1.height} width={size.face1.width} />;
    default:
      return <Face1Icon height={size.face1.height} width={size.face1.width} />;
  }
}

const FACE_ICON_SIZE = {
  default: {
    face1: { height: 48, width: 78 },
    face2: { height: 58, width: 78 },
    face3: { height: 58, width: 78 },
  },
  small: {
    face1: { height: 28, width: 44 },
    face2: { height: 34, width: 46 },
    face3: { height: 34, width: 46 },
  },
};

export default ProfileAvatar;
