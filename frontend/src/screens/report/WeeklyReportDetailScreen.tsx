import { ScrollView, View } from 'react-native';
import DetailHeader from '../../components/common/DetailHeader';
import ReportStateCard from '../../components/report/ReportStateCard';
import WeeklyReportSection from '../../components/report/WeeklyReportSection';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { useWeeklyReport } from '../../hooks/report/useWeeklyReport';
import { getReportErrorMessage } from '../../utils/report/getReportErrorMessage';
import type { WeeklyReportDetail } from '../../types/report';

type WeeklyReportDetailScreenProps = {
  reportId: number | null;
  onBack: () => void;
};

function WeeklyReportDetailScreen({
  reportId,
  onBack,
}: WeeklyReportDetailScreenProps) {
  const selectedProfileQuery = useSelectedProfile();
  const profileId = selectedProfileQuery.selectedProfileId;
  const targetReportId = reportId ?? 0;
  const weeklyQuery = useWeeklyReport({
    profileId: profileId ?? 0,
    reportId: targetReportId,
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
          {selectedProfileQuery.isLoading ? (
            <ReportStateCard
              title="프로필 정보를 확인하고 있어요"
              description="선택된 자녀 프로필을 불러오는 중이에요."
            />
          ) : selectedProfileQuery.isError ? (
            <ReportStateCard
              title="프로필을 불러오지 못했어요"
              description={getReportErrorMessage(selectedProfileQuery.error)}
              tone="error"
            />
          ) : !profileId ? (
            <ReportStateCard
              title="선택된 프로필이 없어요"
              description="자녀 프로필을 먼저 선택한 뒤 리포트를 확인해 주세요."
              tone="error"
            />
          ) : !reportId ? (
            <ReportStateCard
              title="주간 리포트를 찾을 수 없어요"
              description="선택한 리포트 정보가 올바르지 않아요."
              tone="error"
            />
          ) : weeklyQuery.isLoading ? (
            <ReportStateCard
              title="주간 리포트를 불러오고 있어요"
              description="아이의 주간 리포트 데이터를 준비하는 중이에요."
            />
          ) : weeklyQuery.isError ? (
            <ReportStateCard
              title="주간 리포트를 불러오지 못했어요"
              description={getReportErrorMessage(weeklyQuery.error)}
              tone="error"
            />
          ) : report ? (
            <WeeklyReportSection report={report} />
          ) : (
            <ReportStateCard
              title="주간 리포트가 없어요"
              description="해당 기간에 생성된 주간 리포트를 찾을 수 없어요."
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function normalizeWeeklyReport(
  report: WeeklyReportDetail | null | undefined,
): WeeklyReportDetail | null {
  if (!report) {
    return null;
  }

  return {
    ...report,
    profileId: report.profileId ?? 0,
    name: report.name ?? '',
    birthDate: report.birthDate ?? '',
    gender: report.gender ?? null,
    reportId: report.reportId ?? 0,
    periodStartDate: report.periodStartDate ?? '',
    periodEndDate: report.periodEndDate ?? '',
    totalChatSessions: report.totalChatSessions ?? 0,
    totalChatDurationSeconds: report.totalChatDurationSeconds ?? 0,
    daysAfterBirth: report.daysAfterBirth ?? 0,
    developmentLevelSnapshot: report.developmentLevelSnapshot ?? 0,
    createdAt: report.createdAt ?? '',
    keywords: {
      ...report.keywords,
      totalWordSpoken: report.keywords?.totalWordSpoken ?? 0,
      topWords: Array.isArray(report.keywords?.topWords)
        ? report.keywords.topWords
        : [],
    },
    parentingRecommendation: {
      ...report.parentingRecommendation,
      parentingGuides: Array.isArray(
        report.parentingRecommendation?.parentingGuides,
      )
        ? report.parentingRecommendation.parentingGuides
        : [],
      parentingRecommendationSummary:
        report.parentingRecommendation?.parentingRecommendationSummary ?? '',
    },
    emotionState: {
      ...report.emotionState,
      emotionScores: Array.isArray(report.emotionState?.emotionScores)
        ? report.emotionState.emotionScores
        : [],
      emotionSummary: report.emotionState?.emotionSummary ?? '',
    },
    developmentStatus: {
      ...report.developmentStatus,
      mluScore: report.developmentStatus?.mluScore ?? 0,
      sentenceCompletenessPct:
        report.developmentStatus?.sentenceCompletenessPct ?? 0,
      contextUnderstandingScore:
        report.developmentStatus?.contextUnderstandingScore ?? 0,
      developmentSummary: report.developmentStatus?.developmentSummary ?? '',
    },
  };
}

export default WeeklyReportDetailScreen;
