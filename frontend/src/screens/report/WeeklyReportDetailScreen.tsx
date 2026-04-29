import { ScrollView, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import DetailHeader from '../../components/common/DetailHeader';
import WeeklyReportSection from '../../components/report/WeeklyReportSection';
import { getWeeklyReport } from '../../api/report/getWeeklyReport';
import { MOCK_WEEKLY_REPORT } from '../../mocks/report';
import { DEFAULT_PROFILE_ID } from '../../mocks/profile';
import type { WeeklyReportDetail } from '../../types/report';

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
  const report = normalizeWeeklyReport(weeklyQuery.data);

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

function normalizeWeeklyReport(
  report: WeeklyReportDetail | null | undefined,
): WeeklyReportDetail {
  if (!report) {
    return MOCK_WEEKLY_REPORT;
  }

  return {
    ...MOCK_WEEKLY_REPORT,
    ...report,
    keywords: {
      ...MOCK_WEEKLY_REPORT.keywords,
      ...report.keywords,
      topWords: Array.isArray(report.keywords?.topWords)
        ? report.keywords.topWords
        : MOCK_WEEKLY_REPORT.keywords.topWords,
    },
    parentingRecommendation: {
      ...MOCK_WEEKLY_REPORT.parentingRecommendation,
      ...report.parentingRecommendation,
      parentingGuides: Array.isArray(
        report.parentingRecommendation?.parentingGuides,
      )
        ? report.parentingRecommendation.parentingGuides
        : MOCK_WEEKLY_REPORT.parentingRecommendation.parentingGuides,
    },
    emotionState: {
      ...MOCK_WEEKLY_REPORT.emotionState,
      ...report.emotionState,
      emotionScores: Array.isArray(report.emotionState?.emotionScores)
        ? report.emotionState.emotionScores
        : MOCK_WEEKLY_REPORT.emotionState.emotionScores,
    },
    developmentStatus: {
      ...MOCK_WEEKLY_REPORT.developmentStatus,
      ...report.developmentStatus,
    },
  };
}

export default WeeklyReportDetailScreen;
