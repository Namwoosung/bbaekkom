import { StatusBar, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import QueryProvider from './src/app/providers/QueryProvider';
import BottomBar from './src/components/BottomBar';
import CollectionScreen from './src/screens/CollectionScreen';
import HomeScreen from './src/screens/HomeScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ReportScreen from './src/screens/ReportScreen';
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
  const [activeScreen, setActiveScreen] = useState<ScreenName>('Home');

  return (
    <SafeAreaView className="flex-1 bg-background-base" edges={['top', 'bottom']}>
      <View className="flex-1">
        <View className="flex-1">
          <CurrentScreen screen={activeScreen} />
        </View>
        <BottomBar activeScreen={activeScreen} onTabPress={setActiveScreen} />
      </View>
    </SafeAreaView>
  );
}

function CurrentScreen({ screen }: { screen: ScreenName }) {
  switch (screen) {
    case 'Collection':
      return <CollectionScreen />;
    case 'Report':
      return <ReportScreen />;
    case 'Profile':
      return <ProfileScreen />;
    case 'Home':
    default:
      return <HomeScreen />;
  }
}

export default App;
