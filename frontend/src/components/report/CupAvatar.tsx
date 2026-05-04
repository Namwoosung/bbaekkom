import Svg, {
  Circle,
  Ellipse,
  LinearGradient,
  Path,
  Stop,
  Defs,
} from 'react-native-svg';
import type { CupAvatarProps } from '../../types/report';

function CupAvatar({ size = 92 }: CupAvatarProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <LinearGradient id="reportCupBody" x1="26" y1="18" x2="94" y2="104">
          <Stop offset="0" stopColor="#A8C8EA" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#5E95D3" stopOpacity="0.82" />
        </LinearGradient>
      </Defs>
      <Circle cx="60" cy="60" r="58" fill="white" />
      <Path
        d="M33 24H88L81 95C80 103 40 103 39 95L33 24Z"
        fill="url(#reportCupBody)"
        stroke="#7C97B6"
        strokeWidth="2"
      />
      <Ellipse cx="60.5" cy="24" rx="28.5" ry="6" fill="#B9CEE7" />
      <Path
        d="M37 40C48 46 75 46 85 40L82 61C68 67 51 67 39 61L37 40Z"
        fill="#4D84CA"
        opacity="0.35"
      />
      <Circle cx="51" cy="62" r="4" fill="#252525" />
      <Circle cx="69" cy="62" r="4" fill="#252525" />
      <Path d="M51 73C56 84 68 84 73 73C66 70 58 70 51 73Z" fill="#3B1715" />
      <Path
        d="M39 80C29 84 27 93 31 97C36 102 45 93 45 83"
        stroke="#4B82C8"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <Path
        d="M82 58C94 50 98 43 102 47C106 51 96 65 85 69"
        stroke="#4B82C8"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default CupAvatar;
