import { View, Text } from 'react-native';
import Button from '../components/Button';
import type { ScreenName } from '../types/navigation';

type ProfileSelectScreenProps = {
  navigate: (screen: ScreenName) => void;
};

export default function ProfileSelectScreen({ navigate }: ProfileSelectScreenProps) {
  return (
    <View className="flex-1 items-center justify-center bg-background-base px-6">
      <Text className="text-2xl font-extrabold text-primary mb-8">프로필 선택</Text>
      
      <View className="w-full gap-4">
        <Button label="메인 화면으로 이동" tone="green" onPress={() => navigate('Home')} />
      </View>
    </View>
  );
}
