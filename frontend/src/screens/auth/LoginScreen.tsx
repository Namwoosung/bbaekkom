import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { login as kakaoLogin } from '@react-native-kakao/user';
import { socialLogin, type SocialLoginData } from '../../api/auth/socialLogin';
import { getNotificationSettings } from '../../api/profile/getNotificationSettings';
import { getProfiles } from '../../api/profile/getProfiles';
import { togglePushNotification } from '../../api/profile/togglePushNotification';
import { updatePin } from '../../api/profile/updatePin';
import { queryClient } from '../../app/queryClient';
import GoogleLogo from '../../assets/icons/auth/google.svg';
import KakaoLogo from '../../assets/icons/auth/kakao.svg';
import NewUserNotificationModal from '../../components/auth/NewUserNotificationModal';
import NewUserPinSetupModal from '../../components/auth/NewUserPinSetupModal';
import { saveRefreshToken } from '../../services/authTokenStorage';
import { useAuthStore } from '../../store/useAuthStore';
import type { ScreenName } from '../../types/navigation';

type LoginScreenProps = {
  noticeMessage?: string;
  onLogin: () => void;
  navigate: (screen: ScreenName) => void;
};

type NewUserStep = 'none' | 'notification' | 'pin';

export default function LoginScreen({
  noticeMessage = '',
  onLogin,
  navigate,
}: LoginScreenProps) {
  const [isKakaoLoading, setIsKakaoLoading] = useState(false);
  const [kakaoLoginError, setKakaoLoginError] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleLoginError, setGoogleLoginError] = useState('');
  const [newUserStep, setNewUserStep] = useState<NewUserStep>('none');
  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [hasPushSettingLoaded, setHasPushSettingLoaded] = useState(false);
  const [isPushSaving, setIsPushSaving] = useState(false);
  const [pushErrorMessage, setPushErrorMessage] = useState('');
  const [isPinSaving, setIsPinSaving] = useState(false);
  const [pinErrorMessage, setPinErrorMessage] = useState('');
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  const prefetchData = (accessToken?: string) => {
    queryClient.removeQueries({ queryKey: ['profiles'] });
    return queryClient.fetchQuery({
      queryKey: ['profiles'],
      queryFn: () => getProfiles(accessToken),
    });
  };

  const finishLogin = async (accessToken?: string) => {
    await prefetchData(accessToken);
    onLogin();
  };

  const completeLogin = async (loginData: SocialLoginData) => {
    setAccessToken(loginData.accessToken);
    await saveRefreshToken(loginData.refreshToken);

    if (loginData.isNewUser) {
      setPushErrorMessage('');
      setHasPushSettingLoaded(false);
      setNewUserStep('notification');
      await loadPushSetting();
      return;
    }

    if (!loginData.hasPin) {
      setPinErrorMessage('');
      setNewUserStep('pin');
      return;
    }

    await finishLogin(loginData.accessToken);
  };

  const loadPushSetting = async () => {
    setIsPushSaving(true);

    try {
      const data = await getNotificationSettings();
      setIsPushEnabled(data.isPushEnabled);
      setHasPushSettingLoaded(true);
    } catch {
      setPushErrorMessage(
        '알림 설정을 불러오지 못했어요. 잠시 후 다시 시도해주세요.',
      );
    } finally {
      setIsPushSaving(false);
    }
  };

  const moveToPinSetup = () => {
    setPushErrorMessage('');
    setNewUserStep('pin');
  };

  const handleEnablePush = async () => {
    if (isPushSaving) {
      return;
    }

    setPushErrorMessage('');
    setIsPushSaving(true);

    try {
      let nextIsPushEnabled = isPushEnabled;

      if (!hasPushSettingLoaded) {
        const currentSettings = await getNotificationSettings();
        nextIsPushEnabled = currentSettings.isPushEnabled;
        setIsPushEnabled(nextIsPushEnabled);
        setHasPushSettingLoaded(true);
      }

      if (!nextIsPushEnabled) {
        const toggledSettings = await togglePushNotification();
        nextIsPushEnabled = toggledSettings.isPushEnabled;
        setIsPushEnabled(nextIsPushEnabled);
      }

      moveToPinSetup();
    } catch {
      setPushErrorMessage(
        '알림 설정을 저장하지 못했어요. 잠시 후 다시 시도해주세요.',
      );
    } finally {
      setIsPushSaving(false);
    }
  };

  const handleSubmitPin = async (pin: string) => {
    if (isPinSaving) {
      return;
    }

    setPinErrorMessage('');
    setIsPinSaving(true);

    try {
      await updatePin(pin);
      setNewUserStep('none');
      await finishLogin();
    } catch {
      setPinErrorMessage('PIN을 저장하지 못했어요. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsPinSaving(false);
    }
  };

  const handleKakaoLogin = async () => {
    if (isKakaoLoading) {
      return;
    }

    setKakaoLoginError('');
    setIsKakaoLoading(true);

    try {
      const kakaoToken = await kakaoLogin();
      const kakaoAccessToken = kakaoToken.accessToken;

      if (!kakaoAccessToken) {
        throw new Error('Kakao access token was not returned.');
      }

      const loginData = await socialLogin({
        provider: 'KAKAO',
        providerToken: kakaoAccessToken,
      });

      await completeLogin(loginData);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const isUserCancelled =
        message.toLowerCase().includes('cancel') ||
        message.includes('CANCELED') ||
        message.includes('CANCELLED');

      if (!isUserCancelled) {
        setKakaoLoginError(
          '카카오 로그인에 실패했어요. 잠시 후 다시 시도해주세요.',
        );
      }
    } finally {
      setIsKakaoLoading(false);
    }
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

      await completeLogin(loginData);
    } catch (error) {
      if (isErrorWithCode(error)) {
        const googleErrorCode = error.code;

        if (googleErrorCode === statusCodes.SIGN_IN_CANCELLED) {
          return;
        }

        if (googleErrorCode === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          setGoogleLoginError(
            'Google Play 서비스를 사용할 수 없어요. 업데이트 후 다시 시도해주세요.',
          );
          return;
        }

        if (googleErrorCode === statusCodes.IN_PROGRESS) {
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
    <View className="relative flex-1 overflow-hidden bg-background-base">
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
          {noticeMessage ? (
            <Text className="mt-4 text-center font-bold text-sm text-error">
              {noticeMessage}
            </Text>
          ) : null}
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
            accessibilityRole="button"
            accessibilityState={{ disabled: isKakaoLoading }}
            disabled={isKakaoLoading}
            onPress={handleKakaoLogin}
            style={({ pressed }) => ({
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
            className={`elevation-1 flex-row items-center justify-center rounded-2xl bg-primary py-4 shadow-sm ${
              isKakaoLoading ? 'opacity-70' : 'opacity-100'
            }`}
          >
            <View className="absolute left-6">
              <KakaoLogo width={20} height={20} />
            </View>
            <Text className="font-extrabold text-base text-black opacity-85">
              {isKakaoLoading ? '카카오 로그인 중...' : '카카오로 시작하기'}
            </Text>
          </Pressable>

          {kakaoLoginError ? (
            <Text className="px-2 text-center font-bold text-sm text-error">
              {kakaoLoginError}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isGoogleLoading }}
            disabled={isGoogleLoading}
            onPress={handleGoogleLogin}
            style={({ pressed }) => ({
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
            className={`elevation-1 flex-row items-center justify-center rounded-2xl border border-zinc-200 bg-white py-4 shadow-sm ${
              isGoogleLoading ? 'opacity-70' : 'opacity-100'
            }`}
          >
            <View className="absolute left-6">
              <GoogleLogo width={20} height={20} />
            </View>
            <Text className="font-extrabold text-base text-black opacity-85">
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

      <NewUserNotificationModal
        errorMessage={pushErrorMessage}
        isSaving={isPushSaving}
        onEnableAndContinue={handleEnablePush}
        onSkip={moveToPinSetup}
        visible={newUserStep === 'notification'}
      />
      <NewUserPinSetupModal
        errorMessage={pinErrorMessage}
        isSaving={isPinSaving}
        onSubmit={handleSubmitPin}
        visible={newUserStep === 'pin'}
      />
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
