import { useEffect, useState } from 'react';
import { Alert, StatusBar, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  launchCamera,
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import { refreshAccessToken } from './src/api/auth/refreshAccessToken';
import { getUserInfo } from './src/api/profile/getUserInfo';
import { updatePin } from './src/api/profile/updatePin';
import QueryProvider from './src/app/providers/QueryProvider';
import BottomBar from './src/components/BottomBar';
import NewUserPinSetupModal from './src/components/auth/NewUserPinSetupModal';
import ImageUploadModal from './src/components/ImageUploadModal';
import ObjectCaptureGuideModal from './src/components/ObjectCaptureGuideModal';
import { initializeGoogleSignIn } from './src/lib/google';
import { initializeKakao } from './src/lib/kakao';
import LoginScreen from './src/screens/auth/LoginScreen';
import CollectionScreen from './src/screens/collection/CollectionScreen';
import ConversationScreen from './src/screens/conversation/ConversationScreen';
import HomeScreen from './src/screens/home/HomeScreen';
import ObjectPhotoConfirmScreen from './src/screens/object-photo/ObjectPhotoConfirmScreen';
import ProfileOnboardingScreen from './src/screens/profile/ProfileOnboardingScreen';
import ProfileScreen from './src/screens/profile/ProfileScreen';
import ProfileSelectScreen from './src/screens/profile/ProfileSelectScreen';
import ReportScreen from './src/screens/report/ReportScreen';
import ChatDetailScreen from './src/screens/report/ChatDetailScreen';
import ChatReportDetailScreen from './src/screens/report/ChatReportDetailScreen';
import WeeklyReportDetailScreen from './src/screens/report/WeeklyReportDetailScreen';
import SettingsScreen from './src/screens/settings/SettingsScreen';
import {
  getRefreshToken,
  saveRefreshToken,
} from './src/services/authTokenStorage';
import { clearAuthSession } from './src/services/authSession';
import { useAuthStore } from './src/store/useAuthStore';
import { useCaptureGuideModalStore } from './src/store/useCaptureGuideModalStore';
import { useImageUploadModalStore } from './src/store/useImageUploadModalStore';
import { useObjectPhotoStore } from './src/store/useObjectPhotoStore';
import type { ReportVisibleMonth } from './src/types/report';
import type { ScreenName } from './src/types/navigation';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  useEffect(() => {
    initializeGoogleSignIn();
    initializeKakao();
  }, []);

  return (
    <SafeAreaProvider>
      <QueryProvider>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <AppContent />
      </QueryProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isBootstrappingAuth, setIsBootstrappingAuth] = useState(true);
  const [needsPinSetup, setNeedsPinSetup] = useState(false);
  const [isPinSaving, setIsPinSaving] = useState(false);
  const [pinErrorMessage, setPinErrorMessage] = useState('');
  const [activeScreen, setActiveScreen] = useState<ScreenName>(
    isAuthenticated ? 'ProfileSelect' : 'Login',
  );
  const [reportSelectedDate, setReportSelectedDate] = useState(() =>
    toDateKey(new Date()),
  );
  const [reportVisibleMonth, setReportVisibleMonth] =
    useState<ReportVisibleMonth>(() => getVisibleMonth(new Date()));
  const [selectedWeeklyReportId, setSelectedWeeklyReportId] = useState<
    number | null
  >(null);
  const [selectedChatSessionId, setSelectedChatSessionId] = useState<
    string | null
  >(null);
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const accessToken = useAuthStore((state) => state.accessToken);
  const authResetVersion = useAuthStore((state) => state.authResetVersion);
  const closeCaptureGuideModal = useCaptureGuideModalStore(
    (state) => state.close,
  );
  const isCaptureGuideModalOpen = useCaptureGuideModalStore(
    (state) => state.isOpen,
  );
  const closeImageUploadModal = useImageUploadModalStore(
    (state) => state.close,
  );
  const isImageUploadModalOpen = useImageUploadModalStore(
    (state) => state.isOpen,
  );
  const setSelectedImage = useObjectPhotoStore(
    (state) => state.setSelectedImage,
  );

  useEffect(() => {
    const bootstrapAuth = async () => {
      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) {
          return;
        }

        const refreshed = await refreshAccessToken({ refreshToken });
        setAccessToken(refreshed.accessToken);
        await saveRefreshToken(refreshed.refreshToken);

        const userInfo = await getUserInfo();

        setIsAuthenticated(true);
        setActiveScreen('ProfileSelect');

        if (!userInfo.hasPin) {
          setPinErrorMessage('');
          setNeedsPinSetup(true);
        }
      } catch {
        await clearAuthSession();
      } finally {
        setIsBootstrappingAuth(false);
      }
    };

    bootstrapAuth();
  }, [setAccessToken]);

  useEffect(() => {
    if (isBootstrappingAuth || !isAuthenticated || accessToken) {
      return;
    }

    setIsAuthenticated(false);
    setNeedsPinSetup(false);
    setPinErrorMessage('');
    setActiveScreen('Login');
    setSelectedWeeklyReportId(null);
    setSelectedChatSessionId(null);
  }, [accessToken, authResetVersion, isAuthenticated, isBootstrappingAuth]);

  const handleLogin = () => {
    setIsAuthenticated(true);
    setActiveScreen('ProfileSelect');
  };

  const handleSubmitPin = async (pin: string) => {
    if (isPinSaving) {
      return;
    }

    setPinErrorMessage('');
    setIsPinSaving(true);

    try {
      await updatePin(pin);
      setNeedsPinSetup(false);
      setActiveScreen('ProfileSelect');
    } catch {
      setPinErrorMessage('PIN을 저장하지 못했어요. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsPinSaving(false);
    }
  };

  const handleTabPress = (screen: ScreenName) => {
    if (screen === 'Report') {
      const today = new Date();
      setReportSelectedDate(toDateKey(today));
      setReportVisibleMonth(getVisibleMonth(today));
      setSelectedWeeklyReportId(null);
      setSelectedChatSessionId(null);
    }

    setActiveScreen(screen);
  };

  const showBottomBar =
    activeScreen !== 'Login' &&
    activeScreen !== 'ProfileSelect' &&
    activeScreen !== 'Settings' &&
    activeScreen !== 'Conversation' &&
    activeScreen !== 'ProfileOnboarding' &&
    activeScreen !== 'ObjectPhotoConfirm' &&
    activeScreen !== 'WeeklyReportDetail' &&
    activeScreen !== 'ChatReportDetail' &&
    activeScreen !== 'ChatDetail';

  const handleImagePickerResponse = (result: ImagePickerResponse) => {
    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert(
        '이미지 선택 실패',
        result.errorMessage ?? '이미지를 선택하지 못했어요.',
      );
      return;
    }

    const image = result.assets?.[0];

    if (!image?.uri) {
      Alert.alert('이미지 선택 실패', '선택한 이미지 정보를 찾지 못했어요.');
      return;
    }

    setSelectedImage(image);
    setActiveScreen('ObjectPhotoConfirm');
  };

  const handleCameraPress = async () => {
    closeCaptureGuideModal();
    closeImageUploadModal();

    const result = await launchCamera({
      mediaType: 'photo',
      saveToPhotos: false,
    });

    handleImagePickerResponse(result);
  };

  const handleImageUploadPress = async () => {
    closeCaptureGuideModal();
    closeImageUploadModal();

    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
    });

    handleImagePickerResponse(result);
  };

  if (isBootstrappingAuth) {
    return (
      <SafeAreaView
        className="flex-1 bg-background-base"
        edges={['top', 'bottom']}
      >
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center font-bold text-base text-zinc-600">
            로그인 정보를 확인하고 있어요...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-background-base"
      edges={['top', 'bottom']}
    >
      <View className="flex-1">
        <View className="flex-1">
          <CurrentScreen
            screen={activeScreen}
            navigate={setActiveScreen}
            onLogin={handleLogin}
            reportSelectedDate={reportSelectedDate}
            reportVisibleMonth={reportVisibleMonth}
            selectedChatSessionId={selectedChatSessionId}
            selectedWeeklyReportId={selectedWeeklyReportId}
            onChatReportPress={(chatSessionId) => {
              setSelectedChatSessionId(chatSessionId);
              setActiveScreen('ChatReportDetail');
            }}
            onChatDetailPress={(chatSessionId) => {
              setSelectedChatSessionId(chatSessionId);
              setActiveScreen('ChatDetail');
            }}
            onChangeReportSelectedDate={setReportSelectedDate}
            onChangeReportVisibleMonth={setReportVisibleMonth}
            onReportBack={() => setActiveScreen('Report')}
            onWeeklyReportPress={(reportId) => {
              setSelectedWeeklyReportId(reportId);
              setActiveScreen('WeeklyReportDetail');
            }}
          />
        </View>
        {showBottomBar && (
          <BottomBar activeScreen={activeScreen} onTabPress={handleTabPress} />
        )}
        <ObjectCaptureGuideModal
          visible={isCaptureGuideModalOpen}
          onCameraPress={handleCameraPress}
          onClose={closeCaptureGuideModal}
          onUploadPress={handleImageUploadPress}
        />
        <ImageUploadModal
          visible={isImageUploadModalOpen}
          onCameraPress={handleCameraPress}
          onClose={closeImageUploadModal}
          onUploadPress={handleImageUploadPress}
        />
        <NewUserPinSetupModal
          errorMessage={pinErrorMessage}
          isSaving={isPinSaving}
          onSubmit={handleSubmitPin}
          visible={needsPinSetup}
        />
      </View>
    </SafeAreaView>
  );
}

function CurrentScreen({
  screen,
  navigate,
  onLogin,
  onChatReportPress,
  onChatDetailPress,
  onChangeReportSelectedDate,
  onChangeReportVisibleMonth,
  onReportBack,
  onWeeklyReportPress,
  reportSelectedDate,
  reportVisibleMonth,
  selectedChatSessionId,
  selectedWeeklyReportId,
}: {
  screen: ScreenName;
  navigate: (screen: ScreenName) => void;
  onLogin: () => void;
  onChatReportPress: (chatSessionId: string) => void;
  onChatDetailPress: (chatSessionId: string) => void;
  onChangeReportSelectedDate: (date: string) => void;
  onChangeReportVisibleMonth: (visibleMonth: ReportVisibleMonth) => void;
  onReportBack: () => void;
  onWeeklyReportPress: (reportId: number) => void;
  reportSelectedDate: string;
  reportVisibleMonth: ReportVisibleMonth;
  selectedChatSessionId: string | null;
  selectedWeeklyReportId: number | null;
}) {
  switch (screen) {
    case 'Login':
      return <LoginScreen onLogin={onLogin} navigate={navigate} />;
    case 'ProfileSelect':
      return <ProfileSelectScreen navigate={navigate} />;
    case 'ProfileOnboarding':
      return <ProfileOnboardingScreen navigate={navigate} />;
    case 'Collection':
      return <CollectionScreen navigate={navigate} />;
    case 'Report':
      return (
        <ReportScreen
          selectedDate={reportSelectedDate}
          visibleMonth={reportVisibleMonth}
          onChangeSelectedDate={onChangeReportSelectedDate}
          onChangeVisibleMonth={onChangeReportVisibleMonth}
          onChatReportPress={onChatReportPress}
          onWeeklyReportPress={onWeeklyReportPress}
        />
      );
    case 'WeeklyReportDetail':
      return (
        <WeeklyReportDetailScreen
          reportId={selectedWeeklyReportId}
          onBack={onReportBack}
        />
      );
    case 'ChatReportDetail':
      return (
        <ChatReportDetailScreen
          chatSessionId={selectedChatSessionId}
          onBack={onReportBack}
          onChatDetailPress={onChatDetailPress}
        />
      );
    case 'ChatDetail':
      return (
        <ChatDetailScreen
          chatSessionId={selectedChatSessionId}
          onBack={() => navigate('ChatReportDetail')}
        />
      );
    case 'Profile':
      return <ProfileScreen navigate={navigate} />;
    case 'Settings':
      return <SettingsScreen navigate={navigate} />;
    case 'Conversation':
      return <ConversationScreen navigate={navigate} />;
    case 'ObjectPhotoConfirm':
      return <ObjectPhotoConfirmScreen navigate={navigate} />;
    case 'Home':
    default:
      return <HomeScreen navigate={navigate} />;
  }
}

function getVisibleMonth(date: Date): ReportVisibleMonth {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
  };
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default App;
