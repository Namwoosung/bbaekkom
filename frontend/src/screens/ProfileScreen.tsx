import { Text, View } from 'react-native';
import ScreenTemplate from '../components/ScreenTemplate';

function ProfileScreen() {
  return (
    <ScreenTemplate
      title="Profile"
      description="This screen is ready for account information and settings entry points."
      accentClassName="bg-profile-pink"
    >
      <Text className="font-bold text-xl text-black">Profile Details</Text>
      <View className="mt-4 rounded-2xl bg-background-base p-4">
        <Text className="font-regular text-base leading-6 text-black/70">
          User details, preferences, and related actions can live here.
        </Text>
      </View>
    </ScreenTemplate>
  );
}

export default ProfileScreen;
