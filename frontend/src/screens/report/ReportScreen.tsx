import { Text, View } from 'react-native';
import ScreenTemplate from '../../components/ScreenTemplate';

function ReportScreen() {
  return (
    <ScreenTemplate
      title="Report"
      description="This screen is prepared for summary cards and analytics content."
      accentClassName="bg-profile-green"
    >
      <Text className="font-bold text-xl text-black">Weekly Report</Text>
      <View className="mt-4 rounded-2xl bg-background-base p-4">
        <Text className="font-regular text-base leading-6 text-black/70">
          Charts, metrics, or report summaries can be placed in this section.
        </Text>
      </View>
    </ScreenTemplate>
  );
}

export default ReportScreen;
