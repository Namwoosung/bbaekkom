import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getDailyReports } from '../../api/report/getDailyReports';
import { getReportCalendar } from '../../api/report/getReportCalendar';
import ReportCalendar from '../../components/report/ReportCalendar';
import ReportListSection from '../../components/report/ReportListSection';
import {
  MOCK_DAILY_REPORTS,
  MOCK_REPORT_CALENDAR,
  MOCK_WEEKLY_REPORT,
} from '../../mocks/report';
import { DEFAULT_PROFILE_ID } from '../../mocks/profile';
import type {
  DailyReports,
  ReportCalendar as ReportCalendarType,
} from '../../types/report';

export type ReportVisibleMonth = {
  year: number;
  month: number;
};

type ReportScreenProps = {
  selectedDate: string;
  visibleMonth: ReportVisibleMonth;
  onChangeSelectedDate: (date: string) => void;
  onChangeVisibleMonth: (visibleMonth: ReportVisibleMonth) => void;
  onChatReportPress: (chatSessionId: string) => void;
  onWeeklyReportPress: (reportId: number) => void;
};

function ReportScreen({
  selectedDate,
  visibleMonth,
  onChangeSelectedDate,
  onChangeVisibleMonth,
  onChatReportPress,
  onWeeklyReportPress,
}: ReportScreenProps) {
  const calendarQuery = useQuery({
    queryKey: [
      'reportCalendar',
      DEFAULT_PROFILE_ID,
      visibleMonth.year,
      visibleMonth.month,
    ],
    queryFn: () =>
      getReportCalendar({
        profileId: DEFAULT_PROFILE_ID,
        year: visibleMonth.year,
        month: visibleMonth.month,
      }),
  });

  const calendar = calendarQuery.data ?? getMockCalendar(visibleMonth);

  useEffect(() => {
    const hasSelectedDate = calendar.days.some(
      (day) => day.date === selectedDate,
    );

    if (!hasSelectedDate && calendar.days[0]) {
      onChangeSelectedDate(calendar.days[0].date);
    }
  }, [calendar.days, onChangeSelectedDate, selectedDate]);

  const dailyQuery = useQuery({
    queryKey: ['dailyReports', DEFAULT_PROFILE_ID, selectedDate],
    queryFn: () =>
      getDailyReports({
        profileId: DEFAULT_PROFILE_ID,
        date: selectedDate,
      }),
    enabled: Boolean(selectedDate),
  });

  const dailyReport = dailyQuery.data ?? getMockDailyReport(selectedDate);

  const handleChangeMonth = (offset: number) => {
    const nextDate = new Date(
      visibleMonth.year,
      visibleMonth.month - 1 + offset,
      1,
    );
    const nextYear = nextDate.getFullYear();
    const nextMonth = nextDate.getMonth() + 1;

    onChangeSelectedDate(
      `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`,
    );
    onChangeVisibleMonth({
      year: nextYear,
      month: nextMonth,
    });
  };

  return (
    <View className="flex-1 bg-background-base">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-6 pb-8 pt-12">
          <View className="mb-8">
            <Text className="font-extrabold text-3xl text-black">
              자녀 리포트
            </Text>
            <Text className="mt-3 font-regular text-base leading-6 text-black/70">
              달력에서 날짜를 고르면{'\n'}주간 리포트와 대화 리포트를 볼 수 있어요.
            </Text>
          </View>

          <ReportCalendar
            days={calendar.days}
            month={calendar.month}
            selectedDate={selectedDate}
            year={calendar.year}
            onChangeMonth={handleChangeMonth}
            onSelectDate={onChangeSelectedDate}
          />

          <ReportListSection
            report={dailyReport}
            onChatReportPress={onChatReportPress}
            onWeeklyReportPress={onWeeklyReportPress}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function getMockCalendar(visibleMonth: { year: number; month: number }) {
  if (
    visibleMonth.year === MOCK_REPORT_CALENDAR.year &&
    visibleMonth.month === MOCK_REPORT_CALENDAR.month
  ) {
    return MOCK_REPORT_CALENDAR;
  }

  return createEmptyCalendar(visibleMonth.year, visibleMonth.month);
}

function createEmptyCalendar(year: number, month: number): ReportCalendarType {
  const lastDay = new Date(year, month, 0).getDate();

  return {
    year,
    month,
    days: Array.from({ length: lastDay }, (_, index) => {
      const day = index + 1;

      return {
        date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        dailyReportCount: 0,
        dailyChatSessionIds: [],
        weeklyReportId: null,
      };
    }),
  };
}

function getMockDailyReport(date: string): DailyReports {
  if (date === MOCK_DAILY_REPORTS.date) {
    return MOCK_DAILY_REPORTS;
  }

  return {
    date,
    dailyReports: [],
    weeklyReport:
      date >= MOCK_WEEKLY_REPORT.periodStartDate &&
      date <= MOCK_WEEKLY_REPORT.periodEndDate
        ? {
            reportId: MOCK_WEEKLY_REPORT.reportId,
            periodStartDate: MOCK_WEEKLY_REPORT.periodStartDate,
            periodEndDate: MOCK_WEEKLY_REPORT.periodEndDate,
            totalChatSessions: MOCK_WEEKLY_REPORT.totalChatSessions,
            totalChatDurationSeconds:
              MOCK_WEEKLY_REPORT.totalChatDurationSeconds,
            createdAt: MOCK_WEEKLY_REPORT.createdAt,
            reportYear: Number(MOCK_WEEKLY_REPORT.periodStartDate.slice(0, 4)),
            reportWeek: 17,
          }
        : null,
  };
}

export default ReportScreen;
