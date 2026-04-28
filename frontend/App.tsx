import { StatusBar, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import QueryProvider from './src/app/providers/QueryProvider';
import BottomBar from './src/components/BottomBar';
import CollectionScreen from './src/screens/CollectionScreen';
import ConversationScreen from './src/screens/ConversationScreen';
import HomeScreen from './src/screens/HomeScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ReportScreen from './src/screens/ReportScreen';
import LoginScreen from './src/screens/LoginScreen';
import ProfileSelectScreen from './src/screens/ProfileSelectScreen';
import ProfileOnboardingScreen from './src/screens/ProfileOnboardingScreen';
import SettingsScreen from './src/screens/SettingsScreen';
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

  const handleLogin = () => {
    setIsAuthenticated(true);
    setActiveScreen('ProfileSelect');
  };

  const showBottomBar =
    activeScreen !== 'Login' &&
    activeScreen !== 'ProfileSelect' &&
    activeScreen !== 'Settings' &&
    activeScreen !== 'Conversation' &&
    activeScreen !== 'ProfileOnboarding';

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
    case 'Home':
    default:
      return <HomeScreen navigate={navigate} />;
  }
}

export default App;
