import { View, Text, Image, Pressable } from 'react-native';
import { getProfile } from '../../api/profile/getProfile';
import { queryClient } from '../../app/queryClient';
import GoogleLogo from '../../assets/icons/auth/google.svg';
import KakaoLogo from '../../assets/icons/auth/kakao.svg';
import type { ScreenName } from '../../types/navigation';

type LoginScreenProps = {
  onLogin: () => void;
  navigate: (screen: ScreenName) => void;
};

export default function LoginScreen({ onLogin, navigate }: LoginScreenProps) {
  // Prefetch profile data when login is successful
  const prefetchData = () => {
    queryClient.prefetchQuery({
      queryKey: ['profile', 1],
      queryFn: () => getProfile(1),
    });
  };

  // TODO: 실제 Kakao SDK 연동
  const handleKakaoLogin = () => {
    prefetchData();
    onLogin();
  };

  // TODO: 실제 Google SDK 연동
  const handleGoogleLogin = () => {
    prefetchData();
    onLogin();
  };

  return (
    <View className="relative flex-1 overflow-hidden bg-[#FFFDF8]">
      {/* Background Decorative Elements */}
      <View className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#FFF0E0] opacity-60" />
      <View className="absolute -right-20 top-1/4 h-48 w-48 rounded-full bg-[#E5F4FF] opacity-60" />
      <View className="absolute -left-12 bottom-1/4 h-40 w-40 rounded-full bg-[#F3E8FF] opacity-60" />

      <View className="flex-1 px-6 pt-12">
        {/* Brand Section */}
        <View className="mb-6 mt-6 items-center">
          <Image
            source={require('../../assets/images/brand/appLogo.png')}
            className="mb-4 h-56 w-56"
            resizeMode="contain"
          />
          <Text className="text-center font-bold text-[18px] leading-relaxed text-zinc-700">
            우리 아이만의 사물 친구를 만나보세요
          </Text>
        </View>

        {/* Feature Highlights Section */}
        <View className="mt-4 flex-1 items-center justify-start px-2">
          <View className="w-full gap-y-3">
            <FeatureItem icon="🧸" text="사물을 귀여운 친구로 만들어요" />
            <FeatureItem icon="💬" text="아이와 대화하며 성장을 기록해요" />
            <FeatureItem icon="📊" text="부모님은 리포트로 확인해요" />
          </View>
        </View>

        {/* Login Area */}
        <View className="mb-8 w-full gap-3 px-2">
          <Pressable
            onPress={handleKakaoLogin}
            style={({ pressed }) => ({
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
            className="elevation-1 flex-row items-center justify-center rounded-[20px] bg-[#FEE500] py-[16px] shadow-sm"
          >
            <View className="absolute left-6">
              <KakaoLogo width={20} height={20} />
            </View>
            <Text className="font-extrabold text-[15px] text-[#000000] opacity-85">
              카카오로 시작하기
            </Text>
          </Pressable>

          <Pressable
            onPress={handleGoogleLogin}
            style={({ pressed }) => ({
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
            className="elevation-1 flex-row items-center justify-center rounded-[20px] border border-zinc-200 bg-white py-[16px] shadow-sm"
          >
            <View className="absolute left-6">
              <GoogleLogo width={20} height={20} />
            </View>
            <Text className="font-extrabold text-[15px] text-black opacity-85">
              구글로 시작하기
            </Text>
          </Pressable>
        </View>

        {/* Dev Section */}
        {__DEV__ && (
          <View className="flex-row justify-center gap-6 pb-6">
            <Pressable onPress={() => navigate('ProfileSelect')}>
              <Text className="text-[11px] text-zinc-400">dev: profile</Text>
            </Pressable>
            <Pressable onPress={() => navigate('Profile')}>
              <Text className="text-[11px] text-zinc-400">dev: mypage</Text>
            </Pressable>
            <Pressable onPress={() => navigate('Home')}>
              <Text className="text-[11px] text-zinc-400">dev: main</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

function FeatureItem({ icon, text }: { icon: string; text: string }) {
  return (
    <View className="flex-row items-center px-4 py-2">
      <View className="elevation-1 mr-3 h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm">
        <Text className="text-[14px]">{icon}</Text>
      </View>
      <Text className="text-[14px] font-semibold text-zinc-600">{text}</Text>
    </View>
  );
}
