import { Text, View } from 'react-native';
import ScreenTemplate from '../../components/ScreenTemplate';

function CollectionScreen() {
  return (
    <ScreenTemplate
      title="Collection"
      description="This screen is ready for saved items, bookmarks, and grouped content."
      accentClassName="bg-profile-blue"
    >
      <Text className="font-bold text-xl text-black">Collection Preview</Text>
      <View className="mt-4 rounded-2xl bg-background-base p-4">
        <Text className="font-regular text-base leading-6 text-black/70">
          Add collection cards, saved lists, or recent items here.
        </Text>
      </View>
    </ScreenTemplate>
  );
}

export default CollectionScreen;
