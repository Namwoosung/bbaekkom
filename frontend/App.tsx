import { Alert, StatusBar, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { launchImageLibrary } from 'react-native-image-picker';
import QueryProvider from './src/app/providers/QueryProvider';
import BottomBar from './src/components/BottomBar';
import CollectionScreen from './src/screens/CollectionScreen';
import ConversationScreen from './src/screens/ConversationScreen';
import HomeScreen from './src/screens/HomeScreen';
import ImageUploadModal from './src/screens/home/components/ImageUploadModal';
import ObjectPhotoConfirmScreen from './src/screens/ObjectPhotoConfirmScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ReportScreen, {
  type ReportVisibleMonth,
} from './src/screens/ReportScreen';
import ChatReportDetailScreen from './src/screens/ChatReportDetailScreen';
import ChatDetailScreen from './src/screens/ChatDetailScreen';
import LoginScreen from './src/screens/LoginScreen';
import ProfileSelectScreen from './src/screens/ProfileSelectScreen';
import ProfileOnboardingScreen from './src/screens/ProfileOnboardingScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import WeeklyReportDetailScreen from './src/screens/WeeklyReportDetailScreen';
import { useImageUploadModalStore } from './src/store/useImageUploadModalStore';
import { useObjectPhotoStore } from './src/store/useObjectPhotoStore';
import type { ScreenName } from './src/types/navigation';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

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
  const closeImageUploadModal = useImageUploadModalStore(
    (state) => state.close,
  );
  const isImageUploadModalOpen = useImageUploadModalStore(
    (state) => state.isOpen,
  );
  const setSelectedImage = useObjectPhotoStore(
    (state) => state.setSelectedImage,
  );

  const handleLogin = () => {
    setIsAuthenticated(true);
    setActiveScreen('ProfileSelect');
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

  const handleImageUploadPress = async () => {
    closeImageUploadModal();

    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert(
        '이미지 선택 실패',
        result.errorMessage ?? '이미지를 선택하지 못했습니다.',
      );
      return;
    }

    const image = result.assets?.[0];

    if (!image?.uri) {
      Alert.alert('이미지 선택 실패', '선택한 이미지 정보를 찾지 못했습니다.');
      return;
    }

    setSelectedImage(image);
    setActiveScreen('ObjectPhotoConfirm');
  };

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
        <ImageUploadModal
          visible={isImageUploadModalOpen}
          onClose={closeImageUploadModal}
          onUploadPress={handleImageUploadPress}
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
      return <CollectionScreen />;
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
