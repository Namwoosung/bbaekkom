<<<<<<< HEAD
import { StatusBar, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
=======
import { Alert, StatusBar, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { launchImageLibrary } from 'react-native-image-picker';
>>>>>>> develop
import QueryProvider from './src/app/providers/QueryProvider';
import BottomBar from './src/components/BottomBar';
import CollectionScreen from './src/screens/CollectionScreen';
import ConversationScreen from './src/screens/ConversationScreen';
import HomeScreen from './src/screens/HomeScreen';
import ImageUploadModal from './src/screens/home/components/ImageUploadModal';
import ObjectPhotoConfirmScreen from './src/screens/ObjectPhotoConfirmScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ReportScreen from './src/screens/ReportScreen';
import LoginScreen from './src/screens/LoginScreen';
import ProfileSelectScreen from './src/screens/ProfileSelectScreen';
import ProfileOnboardingScreen from './src/screens/ProfileOnboardingScreen';
import SettingsScreen from './src/screens/SettingsScreen';
<<<<<<< HEAD
import { refreshAccessToken } from './src/api/auth/refreshAccessToken';
import { initializeGoogleSignIn } from './src/lib/googleSignIn';
import {
  clearRefreshToken,
  getRefreshToken,
  saveRefreshToken,
} from './src/services/authTokenStorage';
import { useAuthStore } from './src/store/useAuthStore';
=======
import { useImageUploadModalStore } from './src/store/useImageUploadModalStore';
import { useObjectPhotoStore } from './src/store/useObjectPhotoStore';
>>>>>>> develop
import type { ScreenName } from './src/types/navigation';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  useEffect(() => {
    initializeGoogleSignIn();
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
  const [activeScreen, setActiveScreen] = useState<ScreenName>(
    isAuthenticated ? 'ProfileSelect' : 'Login',
  );
<<<<<<< HEAD
  const setAccessToken = useAuthStore(state => state.setAccessToken);
  const clearAccessToken = useAuthStore(state => state.clearAccessToken);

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
        setIsAuthenticated(true);
        setActiveScreen('ProfileSelect');
      } catch {
        clearAccessToken();
        await clearRefreshToken();
      } finally {
        setIsBootstrappingAuth(false);
      }
    };

    bootstrapAuth();
  }, [clearAccessToken, setAccessToken]);
=======
  const closeImageUploadModal = useImageUploadModalStore(
    (state) => state.close,
  );
  const isImageUploadModalOpen = useImageUploadModalStore(
    (state) => state.isOpen,
  );
  const setSelectedImage = useObjectPhotoStore(
    (state) => state.setSelectedImage,
  );
>>>>>>> develop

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

  if (isBootstrappingAuth) {
    return (
      <SafeAreaView
        className="flex-1 bg-background-base"
        edges={['top', 'bottom']}
      >
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center font-bold text-base text-black/60">
            로그인 상태를 확인하는 중이에요...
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
          />
        </View>
        {showBottomBar && (
          <BottomBar activeScreen={activeScreen} onTabPress={setActiveScreen} />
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
