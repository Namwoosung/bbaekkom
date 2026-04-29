import { Pressable, ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getWeeklyReport } from '../api/report/getWeeklyReport';
import { DEFAULT_PROFILE_ID } from './mypage/mocks/profile';
import WeeklyReportSection from './report/components/WeeklyReportSection';
import { MOCK_WEEKLY_REPORT } from './report/mocks/report';

type WeeklyReportDetailScreenProps = {
  reportId: number | null;
  onBack: () => void;
};

function WeeklyReportDetailScreen({
  reportId,
  onBack,
}: WeeklyReportDetailScreenProps) {
  const targetReportId = reportId ?? MOCK_WEEKLY_REPORT.reportId;
  const weeklyQuery = useQuery({
    queryKey: ['weeklyReport', DEFAULT_PROFILE_ID, targetReportId],
    queryFn: () =>
      getWeeklyReport({
        profileId: DEFAULT_PROFILE_ID,
        reportId: targetReportId,
      }),
  });
  const report = weeklyQuery.data ?? MOCK_WEEKLY_REPORT;

  return (
    <View className="flex-1 bg-background-base">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-6 pb-8 pt-5">
          <Pressable
            accessibilityLabel="뒤로 가기"
            accessibilityRole="button"
            className="mb-4 h-11 w-11 items-center justify-center rounded-full bg-white"
            onPress={onBack}
          >
            <Text className="font-extrabold text-2xl text-black">‹</Text>
          </Pressable>
          <WeeklyReportSection report={report} />
        </View>
      </ScrollView>
    </View>
  );
}

export default WeeklyReportDetailScreen;
