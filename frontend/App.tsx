import { useEffect, useState } from 'react';
import { Alert, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  launchImageLibrary,
  type Asset,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import BootSplash from 'react-native-bootsplash';
import { updatePin } from './src/api/profile/updatePin';
import QueryProvider from './src/app/providers/QueryProvider';
import BottomBar from './src/components/BottomBar';
import NewUserPinSetupModal from './src/components/auth/NewUserPinSetupModal';
import ImageUploadModal from './src/components/ImageUploadModal';
import { initializeGoogleSignIn } from './src/lib/google';
import { initializeKakao } from './src/lib/kakao';
import LoginScreen from './src/screens/auth/LoginScreen';
import CollectionScreen from './src/screens/collection/CollectionScreen';
import ConversationScreen from './src/screens/conversation/ConversationScreen';
import HomeScreen from './src/screens/home/HomeScreen';
import ObjectInAppCameraScreen from './src/screens/object-photo/ObjectInAppCameraScreen';
import ObjectPhotoConfirmScreen from './src/screens/object-photo/ObjectPhotoConfirmScreen';
import ProfileOnboardingScreen from './src/screens/profile/ProfileOnboardingScreen';
import ProfileScreen from './src/screens/profile/ProfileScreen';
import ProfileSettingsScreen from './src/screens/profile/ProfileSettingsScreen';
import ProfileSelectScreen from './src/screens/profile/ProfileSelectScreen';
import ReportScreen from './src/screens/report/ReportScreen';
import ChatDetailScreen from './src/screens/report/ChatDetailScreen';
import ChatReportDetailScreen from './src/screens/report/ChatReportDetailScreen';
import WeeklyReportDetailScreen from './src/screens/report/WeeklyReportDetailScreen';
import SettingsScreen from './src/screens/settings/SettingsScreen';
import {
  bootstrapAuthSession,
  markAuthSessionUnauthenticated,
} from './src/services/authBootstrap';
import { useAuthStore } from './src/store/useAuthStore';
import { useImageUploadModalStore } from './src/store/useImageUploadModalStore';
import { useObjectPhotoStore } from './src/store/useObjectPhotoStore';
import type { ReportVisibleMonth } from './src/types/report';
import type { ScreenName } from './src/types/navigation';
import { validateImageAsset } from './src/utils/imageValidation';

function App() {
  useEffect(() => {
    initializeGoogleSignIn();
    initializeKakao();
    BootSplash.hide({ fade: true });
  }, []);

  return (
    <SafeAreaProvider>
      <QueryProvider>
        <StatusBar
          backgroundColor="#FFFFFF"
          barStyle="dark-content"
          hidden={false}
          translucent={false}
        />
        <AppContent />
      </QueryProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [needsPinSetup, setNeedsPinSetup] = useState(false);
  const [isPinSaving, setIsPinSaving] = useState(false);
  const [pinErrorMessage, setPinErrorMessage] = useState('');
  const [authNoticeMessage, setAuthNoticeMessage] = useState('');
  const [activeScreen, setActiveScreen] = useState<ScreenName>('Login');
  const [previousScreen, setPreviousScreen] = useState<ScreenName | null>(null);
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
  const [cameraBackScreen, setCameraBackScreen] = useState<ScreenName>('Home');
  const authStatus = useAuthStore((state) => state.authStatus);
  const unauthenticatedReason = useAuthStore(
    (state) => state.unauthenticatedReason,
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
    let isMounted = true;

    const bootstrapAuth = async () => {
      const result = await bootstrapAuthSession();

      if (!isMounted) {
        return;
      }

      if (result.status === 'authenticated') {
        setActiveScreen('ProfileSelect');

        if (!result.hasPin) {
          setPinErrorMessage('');
          setNeedsPinSetup(true);
        }
        return;
      }

      markAuthSessionUnauthenticated();
    };

    bootstrapAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (authStatus !== 'unauthenticated') {
      return;
    }

    setNeedsPinSetup(false);
    setPinErrorMessage('');
    if (activeScreen !== 'Login' && unauthenticatedReason === 'expired') {
      setAuthNoticeMessage(
        '로그인 정보가 만료되었습니다. 다시 로그인해 주세요.',
      );
    } else {
      setAuthNoticeMessage('');
    }
    setActiveScreen('Login');
    setSelectedWeeklyReportId(null);
    setSelectedChatSessionId(null);
  }, [activeScreen, authStatus, unauthenticatedReason]);

  const handleLogin = () => {
    setAuthNoticeMessage('');
    setPreviousScreen(activeScreen);
    setActiveScreen('ProfileSelect');
  };

  const navigate = (screen: ScreenName) => {
    if (authStatus !== 'authenticated' && screen !== 'Login') {
      setPreviousScreen(activeScreen);
      setActiveScreen('Login');
      return;
    }

    setPreviousScreen(activeScreen);
    setActiveScreen(screen);
  };

  const goBack = () => {
    navigate(
      previousScreen && previousScreen !== 'Login' ? previousScreen : 'Profile',
    );
  };
  const canGoBackFromProfileSelect =
    previousScreen !== null && previousScreen !== 'Login';

  const handleSubmitPin = async (pin: string) => {
    if (isPinSaving) {
      return;
    }

    setPinErrorMessage('');
    setIsPinSaving(true);

    try {
      await updatePin(pin);
      setNeedsPinSetup(false);
      navigate('ProfileSelect');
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

    navigate(screen);
  };

  const showBottomBar =
    activeScreen !== 'Login' &&
    activeScreen !== 'ProfileSelect' &&
    activeScreen !== 'Conversation' &&
    activeScreen !== 'ProfileOnboarding' &&
    activeScreen !== 'ObjectInAppCamera' &&
    activeScreen !== 'ObjectPhotoConfirm' &&
    activeScreen !== 'WeeklyReportDetail' &&
    activeScreen !== 'ChatReportDetail' &&
    activeScreen !== 'ChatDetail' &&
    activeScreen !== 'ProfileSettings';

  const handleSelectedImage = async (image: Asset) => {
    try {
      const validation = await validateImageAsset(image);

      if (!validation.isValid) {
        Alert.alert('이미지 선택 실패', validation.message);
        return;
      }

      setSelectedImage({
        ...image,
        type: validation.mimeType,
      });
      navigate('ObjectPhotoConfirm');
    } catch {
      Alert.alert(
        '이미지 선택 실패',
        '이미지 파일을 확인하지 못했어요. 다시 선택해 주세요.',
      );
    }
  };

  const handleImagePickerResponse = async (result: ImagePickerResponse) => {
    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert('이미지 선택 실패', '이미지를 선택하지 못했어요.');
      return;
    }

    const image = result.assets?.[0];

    if (!image?.uri) {
      Alert.alert('이미지 선택 실패', '선택한 이미지 정보를 찾지 못했어요.');
      return;
    }

    await handleSelectedImage(image);
  };

  const handleCameraPress = () => {
    closeImageUploadModal();
    setCameraBackScreen('Home');
    navigate('ObjectInAppCamera');
  };

  const handleImageUploadPress = async () => {
    closeImageUploadModal();

    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
    });

    await handleImagePickerResponse(result);
  };

  if (authStatus === 'checking') {
    return (
      <SafeAreaView
        className="flex-1 bg-background-base"
        edges={['top', 'bottom']}
      >
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-base font-bold text-zinc-600">
            로그인 정보를 확인하고 있어요...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <View className="flex-1">
        <View className="flex-1">
          <CurrentScreen
            screen={activeScreen}
            navigate={navigate}
            goBack={goBack}
            canGoBackFromProfileSelect={canGoBackFromProfileSelect}
            onLogin={handleLogin}
            authNoticeMessage={authNoticeMessage}
            reportSelectedDate={reportSelectedDate}
            reportVisibleMonth={reportVisibleMonth}
            selectedChatSessionId={selectedChatSessionId}
            selectedWeeklyReportId={selectedWeeklyReportId}
            cameraBackScreen={cameraBackScreen}
            onChatReportPress={(chatSessionId) => {
              setSelectedChatSessionId(chatSessionId);
              navigate('ChatReportDetail');
            }}
            onChatDetailPress={(chatSessionId) => {
              setSelectedChatSessionId(chatSessionId);
              navigate('ChatDetail');
            }}
            onChangeReportSelectedDate={setReportSelectedDate}
            onChangeReportVisibleMonth={setReportVisibleMonth}
            onReportBack={() => navigate('Report')}
            onWeeklyReportPress={(reportId) => {
              setSelectedWeeklyReportId(reportId);
              navigate('WeeklyReportDetail');
            }}
            onObjectCaptureUploadPress={handleImageUploadPress}
            onObjectCaptureImageSelected={handleSelectedImage}
          />
        </View>
        {showBottomBar && (
          <BottomBar
            activeScreen={
              activeScreen === 'Settings' ? 'Profile' : activeScreen
            }
            onTabPress={handleTabPress}
          />
        )}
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
  goBack,
  canGoBackFromProfileSelect,
  onLogin,
  onChatReportPress,
  onChatDetailPress,
  onChangeReportSelectedDate,
  onChangeReportVisibleMonth,
  onReportBack,
  onWeeklyReportPress,
  onObjectCaptureUploadPress,
  onObjectCaptureImageSelected,
  authNoticeMessage,
  reportSelectedDate,
  reportVisibleMonth,
  selectedChatSessionId,
  selectedWeeklyReportId,
  cameraBackScreen,
}: {
  screen: ScreenName;
  navigate: (screen: ScreenName) => void;
  goBack: () => void;
  canGoBackFromProfileSelect: boolean;
  onLogin: () => void;
  onChatReportPress: (chatSessionId: string) => void;
  onChatDetailPress: (chatSessionId: string) => void;
  onChangeReportSelectedDate: (date: string) => void;
  onChangeReportVisibleMonth: (visibleMonth: ReportVisibleMonth) => void;
  onReportBack: () => void;
  onWeeklyReportPress: (reportId: number) => void;
  onObjectCaptureUploadPress: () => void;
  onObjectCaptureImageSelected: (image: Asset) => Promise<void>;
  authNoticeMessage: string;
  reportSelectedDate: string;
  reportVisibleMonth: ReportVisibleMonth;
  selectedChatSessionId: string | null;
  selectedWeeklyReportId: number | null;
  cameraBackScreen: ScreenName;
}) {
  switch (screen) {
    case 'Login':
      return (
        <LoginScreen
          noticeMessage={authNoticeMessage}
          onLogin={onLogin}
          navigate={navigate}
        />
      );
    case 'ProfileSelect':
      return (
        <ProfileSelectScreen
          navigate={navigate}
          onBack={goBack}
          showBackButton={canGoBackFromProfileSelect}
        />
      );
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
    case 'ProfileSettings':
      return <ProfileSettingsScreen navigate={navigate} />;
    case 'Settings':
      return <SettingsScreen navigate={navigate} />;
    case 'Conversation':
      return <ConversationScreen navigate={navigate} />;
    case 'ObjectInAppCamera':
      return (
        <ObjectInAppCameraScreen
          onBack={() => navigate(cameraBackScreen)}
          onCapture={onObjectCaptureImageSelected}
          onUploadPress={onObjectCaptureUploadPress}
        />
      );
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
