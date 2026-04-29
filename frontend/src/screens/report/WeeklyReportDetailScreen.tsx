import { ScrollView, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import DetailHeader from '../../components/common/DetailHeader';
import WeeklyReportSection from '../../components/report/WeeklyReportSection';
import { getWeeklyReport } from '../../api/report/getWeeklyReport';
import { MOCK_WEEKLY_REPORT } from '../../mocks/report';
import { DEFAULT_PROFILE_ID } from '../../mocks/profile';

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
  const report = {
    ...(weeklyQuery.data ?? MOCK_WEEKLY_REPORT),
    keywords: MOCK_WEEKLY_REPORT.keywords,
  };

  return (
    <View className="flex-1 bg-background-base">
      <DetailHeader title="주간 리포트" onBack={onBack} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow"
        showsVerticalScrollIndicator={false}
      >
        <View className="px-6 pb-8 pt-6">
          <WeeklyReportSection report={report} />
        </View>
      </ScrollView>
    </View>
  );
}

export default WeeklyReportDetailScreen;
