import { View, Text, Image, Pressable } from 'react-native';
import type { ScreenName } from '../types/navigation';
import KakaoLogo from '../assets/icons/auth/kakao.svg';
import GoogleLogo from '../assets/icons/auth/google.svg';
import { queryClient } from '../app/queryClient';
import { getProfile } from '../api/profile/getProfile';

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
    <View className="flex-1 bg-[#FFFDF8] relative overflow-hidden">
      {/* Background Decorative Elements */}
      <View className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-[#FFF0E0] opacity-60" />
      <View className="absolute top-1/4 -right-20 w-48 h-48 rounded-full bg-[#E5F4FF] opacity-60" />
      <View className="absolute bottom-1/4 -left-12 w-40 h-40 rounded-full bg-[#F3E8FF] opacity-60" />
      


      <View className="flex-1 px-6 pt-12">
        {/* Brand Section */}
        <View className="items-center mb-6 mt-6">
          <Image
            source={require('../assets/images/brand/app-logo.png')}
            className="w-56 h-56 mb-4"
            resizeMode="contain"
          />
          <Text className="text-[18px] text-zinc-700 font-bold text-center leading-relaxed">
            우리 아이만의 사물 친구를 만나보세요
          </Text>
        </View>

        {/* Feature Highlights Section */}
        <View className="flex-1 items-center px-2 justify-start mt-4">
          <View className="w-full gap-y-3">
            <FeatureItem icon="🧸" text="사물을 귀여운 친구로 만들어요" />
            <FeatureItem icon="💬" text="아이와 대화하며 성장을 기록해요" />
            <FeatureItem icon="📊" text="부모님은 리포트로 확인해요" />
          </View>
        </View>

        {/* Login Area */}
        <View className="w-full px-2 mb-8 gap-3">
            <Pressable
              onPress={handleKakaoLogin}
              style={({ pressed }) => ({
                opacity: pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
              className="flex-row items-center justify-center rounded-[20px] bg-[#FEE500] py-[16px] shadow-sm elevation-1"
            >
              <View className="absolute left-6">
                <KakaoLogo width={20} height={20} />
              </View>
              <Text className="text-[#000000] text-[15px] font-extrabold opacity-85">
                카카오로 시작하기
              </Text>
            </Pressable>

            <Pressable
              onPress={handleGoogleLogin}
              style={({ pressed }) => ({
                opacity: pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
              className="flex-row items-center justify-center rounded-[20px] bg-white py-[16px] border border-zinc-200 shadow-sm elevation-1"
            >
              <View className="absolute left-6">
                <GoogleLogo width={20} height={20} />
              </View>
              <Text className="text-black text-[15px] font-extrabold opacity-85">
                구글로 시작하기
              </Text>
            </Pressable>
          </View>

        {/* Dev Section */}
        {__DEV__ && (
          <View className="flex-row justify-center pb-6 gap-6">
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
      <View className="w-8 h-8 rounded-full bg-white items-center justify-center mr-3 shadow-sm elevation-1">
        <Text className="text-[14px]">{icon}</Text>
      </View>
      <Text className="text-[14px] text-zinc-600 font-semibold">{text}</Text>
    </View>
  );
}
