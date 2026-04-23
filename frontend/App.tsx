/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { StatusBar, StyleSheet, useColorScheme } from 'react-native';
import QueryProvider from './src/app/providers/QueryProvider';
import { Text, View } from 'react-native';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <QueryProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AppContent />
    </QueryProvider>
  );
}

function AppContent() {
  return (
    <View className="flex-1 items-center justify-center bg-red-500">
      <Text className="text-xl text-white">테스트</Text>
    </View>
  );
}

export default App;
