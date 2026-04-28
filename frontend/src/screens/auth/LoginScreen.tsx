import { useEffect, useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { socialLogin } from '../../api/auth/socialLogin';
import { getProfile } from '../../api/profile/getProfile';
import { queryClient } from '../../app/queryClient';
import GoogleLogo from '../../assets/icons/auth/google.svg';
import KakaoLogo from '../../assets/icons/auth/kakao.svg';
import { initializeGoogleSignIn } from '../../lib/googleSignIn';
import { saveRefreshToken } from '../../services/authTokenStorage';
import { useAuthStore } from '../../store/useAuthStore';
import type { ScreenName } from '../../types/navigation';

type LoginScreenProps = {
  onLogin: () => void;
  navigate: (screen: ScreenName) => void;
};

export default function LoginScreen({ onLogin, navigate }: LoginScreenProps) {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleLoginError, setGoogleLoginError] = useState('');
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  useEffect(() => {
    initializeGoogleSignIn();
  }, []);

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

  const handleGoogleLogin = async () => {
    if (isGoogleLoading) {
      return;
    }

    setGoogleLoginError('');
    setIsGoogleLoading(true);

    try {
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      const signInResponse = await GoogleSignin.signIn();
      if (signInResponse.type === 'cancelled') {
        return;
      }

      const googleIdToken = signInResponse.data.idToken;
      if (!googleIdToken) {
        throw new Error('Google ID token was not returned.');
      }

      const loginData = await socialLogin({
        provider: 'GOOGLE',
        providerToken: googleIdToken,
      });

      setAccessToken(loginData.accessToken);
      await saveRefreshToken(loginData.refreshToken);

      if (loginData.isNewUser) {
        // TODO: 신규 유저 알림 설정 모달 표시
      }

      prefetchData();
      onLogin();
    } catch (error) {
      if (isErrorWithCode(error)) {
        if (error.code === statusCodes.SIGN_IN_CANCELLED) {
          return;
        }

        if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          setGoogleLoginError(
            'Google Play 서비스를 사용할 수 없어요. 업데이트 후 다시 시도해주세요.',
          );
          return;
        }

        if (error.code === statusCodes.IN_PROGRESS) {
          return;
        }
      }

      setGoogleLoginError(
        '구글 로그인에 실패했어요. 잠시 후 다시 시도해주세요.',
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <View className="relative flex-1 overflow-hidden bg-[#FFFDF8]">
      <View className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#FFF0E0] opacity-60" />
      <View className="absolute -right-20 top-1/4 h-48 w-48 rounded-full bg-[#E5F4FF] opacity-60" />
      <View className="absolute -left-12 bottom-1/4 h-40 w-40 rounded-full bg-[#F3E8FF] opacity-60" />

      <View className="flex-1 px-6 pt-12">
        <View className="mb-6 mt-6 items-center">
          <Image
            source={require('../../assets/images/brand/appLogo.png')}
            className="mb-4 h-56 w-56"
            resizeMode="contain"
          />
          <Text className="text-center font-bold text-lg leading-relaxed text-zinc-700">
            우리 아이만의 사물 친구를 만나보세요
          </Text>
        </View>

        <View className="mt-4 flex-1 items-center justify-start px-2">
          <View className="w-full gap-y-3">
            <FeatureItem icon="✨" text="사물을 따뜻한 친구로 만들어요" />
            <FeatureItem icon="🌱" text="아이와 대화하며 성장을 기록해요" />
            <FeatureItem icon="📒" text="부모님은 리포트로 확인해요" />
          </View>
        </View>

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
            <Text className="font-extrabold text-[15px] text-black opacity-85">
              카카오로 시작하기
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isGoogleLoading }}
            disabled={isGoogleLoading}
            onPress={handleGoogleLogin}
            style={({ pressed }) => ({
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
            className={`elevation-1 flex-row items-center justify-center rounded-[20px] border border-zinc-200 bg-white py-[16px] shadow-sm ${
              isGoogleLoading ? 'opacity-70' : 'opacity-100'
            }`}
          >
            <View className="absolute left-6">
              <GoogleLogo width={20} height={20} />
            </View>
            <Text className="font-extrabold text-[15px] text-black opacity-85">
              {isGoogleLoading ? '구글 로그인 중...' : '구글로 시작하기'}
            </Text>
          </Pressable>

          {googleLoginError ? (
            <Text className="px-2 text-center font-bold text-sm text-error">
              {googleLoginError}
            </Text>
          ) : null}
        </View>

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
        <Text className="text-sm">{icon}</Text>
      </View>
      <Text className="text-sm font-semibold text-zinc-600">{text}</Text>
    </View>
  );
}
