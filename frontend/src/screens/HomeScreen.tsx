import { useMutation } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { startConversation } from '../api/conversation/startConversation';
import { useConversationStore } from '../store/useConversationStore';
import { useImageUploadModalStore } from '../store/useImageUploadModalStore';
import type { ScreenName } from '../types/navigation';

const RECENT_CHARACTER_ID = 1;
const DEFAULT_CONVERSATION_MINUTES = 10;

type HomeScreenProps = {
  navigate: (screen: ScreenName) => void;
};

type RecentObjectCardProps = {
  isStartingConversation: boolean;
  onCollectionPress: () => void;
  onStartConversationPress: () => void;
};

type PressableButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
};

function HomeScreen({ navigate }: HomeScreenProps) {
  const hasRecentObject = true; // TODO: API 연동 후 최근 대화한 사물/친구 여부로 변경
  const openImageUploadModal = useImageUploadModalStore((state) => state.open);
  const setChatSessionId = useConversationStore(
    (state) => state.setChatSessionId,
  );

  const startConversationMutation = useMutation({
    mutationFn: () =>
      startConversation({
        characterId: RECENT_CHARACTER_ID,
        requestedTimerMinutes: DEFAULT_CONVERSATION_MINUTES,
      }),
    onError: (error) => {
      console.log('대화 시작 실패:', error);
    },
    onSuccess: (data) => {
      console.log('대화 시작 성공:', data.chatSessionId);
      setChatSessionId(data.chatSessionId);
      navigate('Conversation');
    },
  });

  return (
    <View className="flex-1 bg-background-base px-8 pt-6">
      <ProfileChip />

      <View className="mt-10 flex-1">
        <Text className="p-3 font-extrabold text-3xl leading-10 text-black">
          최근 대화한 {hasRecentObject ? '사물' : '친구'}
        </Text>

        {hasRecentObject ? (
          <RecentObjectCard
            isStartingConversation={startConversationMutation.isPending}
            onCollectionPress={() => navigate('Collection')}
            onStartConversationPress={() => startConversationMutation.mutate()}
          />
        ) : (
          <EmptyFriendCard />
        )}

        <NewFriendCard onPress={openImageUploadModal} />
      </View>
    </View>
  );
}

function ProfileChip() {
  return (
    <View className="self-start rounded-3xl bg-white px-3 py-2">
      <View className="flex-row items-center">
        <AvatarMark />
        <Text className="ml-3 font-extrabold text-2xl text-black">아이1</Text>
      </View>
    </View>
  );
}

function AvatarMark() {
  return (
    <View className="h-16 w-16 overflow-hidden rounded-full bg-primary">
      <View className="absolute bottom-2 right-1 -rotate-12 flex-row items-end">
        <View className="h-7 w-7 items-center justify-end rounded-full bg-white pb-1.5">
          <View className="h-2.5 w-2.5 rounded-full bg-zinc-900" />
        </View>
        <View className="-ml-1 h-7 w-7 items-center justify-end rounded-full bg-white pb-2">
          <View className="h-2.5 w-2.5 rounded-full bg-zinc-900" />
        </View>
      </View>
    </View>
  );
}

function RecentObjectCard({
  isStartingConversation,
  onCollectionPress,
  onStartConversationPress,
}: RecentObjectCardProps) {
  return (
    <View className="mt-3 rounded-2xl border-2 border-zinc-300 bg-white px-4 pb-6 pt-7">
      <HomeActionButton
        label="오늘은 무슨 얘기를 해볼까?"
        onPress={onCollectionPress}
        variant="primary"
      />

      <HomeActionButton
        disabled={isStartingConversation}
        label={isStartingConversation ? '시작 중...' : '놀러 가기'}
        onPress={onStartConversationPress}
        variant="secondary"
      />
    </View>
  );
}

function HomeActionButton({
  label,
  onPress,
  disabled = false,
  variant = 'secondary',
}: PressableButtonProps) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={isPrimary ? '-mt-12 self-center' : 'mt-5'}
      disabled={disabled}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          className={
            isPrimary
              ? `rounded-full px-7 py-4 shadow-sm ${
                  pressed ? 'bg-button-yellowPressed' : 'bg-secondary'
                }`
              : `rounded-2xl border-2 border-zinc-300 py-4 ${
                  pressed || disabled
                    ? 'bg-background-gray'
                    : 'bg-background-base'
                }`
          }
        >
          <Text
            className={`text-center font-extrabold ${
              isPrimary ? 'text-xl text-white' : 'text-2xl text-black'
            }`}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function EmptyFriendCard() {
  return (
    <View className="mt-5 h-96 rounded-2xl bg-white px-5 py-8 shadow-md">
      <Text className="font-extrabold text-2xl leading-9 text-black">
        아직 친구가 없어요...
        {'\n'}물건을 찍어서 친구를 만들어
        {'\n'}보아요
      </Text>

      <View className="flex-1 items-center justify-end pb-1">
        <Text className="font-light text-8xl leading-tight text-zinc-800">
          ?
        </Text>
        <View className="h-10 w-60 rounded-full bg-zinc-300" />
      </View>
    </View>
  );
}

function NewFriendCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      className="mt-12 rounded-2xl border-2 border-zinc-300 bg-white px-8 py-7"
      onPress={onPress}
    >
      {({ pressed }) => (
        <View className={pressed ? 'opacity-80' : 'opacity-100'}>
          <View className="flex-row items-center justify-between">
            <Text className="font-extrabold text-2xl leading-9 text-black">
              새 친구
              {'\n'}만들러 가기
            </Text>
            <CameraIcon />
          </View>
        </View>
      )}
    </Pressable>
  );
}

function CupCharacter() {
  return (
    <Svg width={286} height={290} viewBox="0 0 286 290" fill="none">
      <Defs>
        <LinearGradient id="cupBody" x1="47" y1="33" x2="219" y2="254">
          <Stop offset="0" stopColor="#98BDE4" stopOpacity="0.9" />
          <Stop offset="0.52" stopColor="#6FA8DB" stopOpacity="0.72" />
          <Stop offset="1" stopColor="#447EC1" stopOpacity="0.78" />
        </LinearGradient>
        <LinearGradient id="water" x1="58" y1="66" x2="222" y2="157">
          <Stop offset="0" stopColor="#558AD3" stopOpacity="0.7" />
          <Stop offset="1" stopColor="#2F65B7" stopOpacity="0.48" />
        </LinearGradient>
      </Defs>

      <Path
        d="M65 210C31 219 21 250 35 265C50 281 84 255 88 221"
        stroke="#3E78C8"
        strokeWidth={17}
        strokeLinecap="round"
      />
      <Path
        d="M221 157C251 140 254 110 266 116C279 124 258 172 232 187"
        stroke="#3E78C8"
        strokeWidth={17}
        strokeLinecap="round"
      />
      <Path
        d="M258 116L270 105M258 116L268 128M258 116L250 104"
        stroke="#3E78C8"
        strokeWidth={8}
        strokeLinecap="round"
      />

      <Path
        d="M54 45H228L209 255C207 273 75 273 73 255L54 45Z"
        fill="url(#cupBody)"
        stroke="#6B88AA"
        strokeOpacity="0.55"
        strokeWidth={3}
      />
      <Ellipse cx={141} cy={45} rx={88} ry={16} fill="#A8C4E5" />
      <Ellipse
        cx={141}
        cy={45}
        rx={88}
        ry={16}
        stroke="#58789D"
        strokeOpacity="0.6"
        strokeWidth={3}
      />
      <Path
        d="M61 75C87 91 199 90 220 75L211 141C181 155 91 154 70 141L61 75Z"
        fill="url(#water)"
      />
      <Ellipse
        cx={141}
        cy={75}
        rx={78}
        ry={13}
        fill="#4D84CA"
        fillOpacity="0.45"
      />

      <Circle cx={117} cy={154} r={11} fill="#282A2D" />
      <Circle cx={159} cy={154} r={11} fill="#282A2D" />
      <Circle cx={138} cy={171} r={5} fill="#282A2D" />
      <Path
        d="M101 180C107 230 169 229 180 181C160 172 124 172 101 180Z"
        fill="#451B17"
      />
      <Path d="M113 181L124 182L119 205Z" fill="white" />
      <Path d="M163 181L174 181L169 205Z" fill="white" />
      <Path
        d="M124 218C136 228 155 228 166 218"
        stroke="#F8A3B7"
        strokeWidth={7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CameraIcon() {
  return (
    <Svg width={96} height={78} viewBox="0 0 96 78" fill="none">
      <Path
        d="M29 15C31 6 38 2 47 2H56C65 2 72 7 74 16L80 17C88 18 92 23 93 31C95 41 95 53 93 63C91 72 86 76 77 76H20C11 76 6 72 4 63C2 53 2 42 4 31C6 23 11 18 20 17L29 15Z"
        fill="black"
      />
      <Circle cx={50} cy={45} r={21} fill="white" />
      <Circle cx={50} cy={45} r={12} fill="black" />
    </Svg>
  );
}

export default HomeScreen;
