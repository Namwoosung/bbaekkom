import { Alert, View } from 'react-native';
import Button from '../components/Button';
import ScreenTemplate from '../components/ScreenTemplate';

function HomeScreen() {
  return (
    <ScreenTemplate
      title="Home"
      description="This screen previews the shared button system and the active Home tab."
      accentClassName="bg-profile-yellow"
    >
      <View className="gap-6">
        <Button label="Button" onPress={() => Alert.alert('Yellow button pressed')} tone="yellow" />
        <Button label="Button" onPress={() => Alert.alert('Blue button pressed')} tone="blue" />
        <Button label="Button" onPress={() => Alert.alert('Pink button pressed')} tone="pink" />
        <Button label="Button" onPress={() => Alert.alert('Green button pressed')} tone="green" />
        <Button label="Inactive" disabled tone="yellow" />
        <Button label="Disabled" disabled tone="blue" />
      </View>
    </ScreenTemplate>
  );
}

export default HomeScreen;
