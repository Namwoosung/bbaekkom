import { Alert, StatusBar, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import {
  launchCamera,
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import QueryProvider from './src/app/providers/QueryProvider';
import BottomBar from './src/components/BottomBar';
import ImageUploadModal from './src/components/ImageUploadModal';
import LoginScreen from './src/screens/auth/LoginScreen';
import CollectionScreen from './src/screens/collection/CollectionScreen';
import ConversationScreen from './src/screens/conversation/ConversationScreen';
import HomeScreen from './src/screens/home/HomeScreen';
import ObjectPhotoConfirmScreen from './src/screens/object-photo/ObjectPhotoConfirmScreen';
import ProfileOnboardingScreen from './src/screens/profile/ProfileOnboardingScreen';
import ProfileScreen from './src/screens/profile/ProfileScreen';
import ProfileSelectScreen from './src/screens/profile/ProfileSelectScreen';
import ReportScreen from './src/screens/report/ReportScreen';
import SettingsScreen from './src/screens/settings/SettingsScreen';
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

  const showBottomBar =
    activeScreen !== 'Login' &&
    activeScreen !== 'ProfileSelect' &&
    activeScreen !== 'Settings' &&
    activeScreen !== 'Conversation' &&
    activeScreen !== 'ProfileOnboarding' &&
    activeScreen !== 'ObjectPhotoConfirm';

  const handleImagePickerResponse = (result: ImagePickerResponse) => {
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

  const handleCameraPress = async () => {
    closeImageUploadModal();

    const result = await launchCamera({
      mediaType: 'photo',
      saveToPhotos: false,
    });

    handleImagePickerResponse(result);
  };

  const handleImageUploadPress = async () => {
    closeImageUploadModal();

    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
    });

    handleImagePickerResponse(result);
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
          />
        </View>
        {showBottomBar && (
          <BottomBar activeScreen={activeScreen} onTabPress={setActiveScreen} />
        )}
        <ImageUploadModal
          visible={isImageUploadModalOpen}
          onCameraPress={handleCameraPress}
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
}: {
  screen: ScreenName;
  navigate: (screen: ScreenName) => void;
  onLogin: () => void;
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
      return <ReportScreen />;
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

export default App;
