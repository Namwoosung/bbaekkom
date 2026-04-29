import { Pressable, Text, View } from 'react-native';
import type { ReportCalendarDay } from '../../../types/report';

type CalendarProps = {
  year: number;
  month: number;
  days: ReportCalendarDay[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onChangeMonth: (offset: number) => void;
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function ReportCalendar({
  year,
  month,
  days,
  selectedDate,
  onSelectDate,
  onChangeMonth,
}: CalendarProps) {
  const cells = buildCalendarCells(year, month, days);
  const todayKey = toDateKey(new Date());

  return (
    <View className="rounded-3xl bg-white px-4 py-5 shadow-sm">
      <View className="mb-4 flex-row items-center justify-between">
        <Pressable
          accessibilityLabel="이전 달"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-full bg-background-base"
          onPress={() => onChangeMonth(-1)}
        >
          <Text className="font-extrabold text-2xl text-black">‹</Text>
        </Pressable>
        <Text className="font-extrabold text-2xl text-black">{month}월</Text>
        <Pressable
          accessibilityLabel="다음 달"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-full bg-background-base"
          onPress={() => onChangeMonth(1)}
        >
          <Text className="font-extrabold text-2xl text-black">›</Text>
        </Pressable>
      </View>

      <View className="mb-2 flex-row">
        {WEEKDAYS.map((day) => (
          <Text
            key={day}
            className="flex-1 text-center font-extrabold text-xs text-black/70"
          >
            {day}
          </Text>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {cells.map((cell, index) => {
          const isSelected = cell?.date === selectedDate;
          const isToday = cell?.date === todayKey;
          const hasDailyReport = Boolean(cell && cell.dailyReportCount > 0);
          const hasWeeklyReport = Boolean(cell?.weeklyReportId);

          return (
            <View
              key={cell?.date ?? `empty-${index}`}
              className="w-[14.285%] p-1"
            >
              {cell ? (
                <Pressable
                  accessibilityLabel={`${cell.date} 리포트`}
                  accessibilityRole="button"
                  className={`aspect-square items-center justify-center rounded-2xl ${
                    isSelected
                      ? 'bg-primary'
                      : isToday
                        ? 'bg-background-yellow'
                        : 'bg-background-base'
                  }`}
                  onPress={() => onSelectDate(cell.date)}
                >
                  <Text className="font-extrabold text-sm text-black">
                    {Number(cell.date.slice(-2))}
                  </Text>
                  <View className="mt-1 h-2 flex-row items-center justify-center">
                    {hasDailyReport && (
                      <View className="mx-0.5 h-1.5 w-1.5 rounded-full bg-info" />
                    )}
                    {hasWeeklyReport && (
                      <View className="mx-0.5 h-1.5 w-1.5 rounded-full bg-button-pink" />
                    )}
                  </View>
                </Pressable>
              ) : (
                <View className="aspect-square" />
              )}
            </View>
          );
        })}
      </View>

      <View className="mt-4 flex-row items-center justify-center gap-4">
        <LegendDot className="bg-info" label="대화" />
        <LegendDot className="bg-button-pink" label="주간" />
      </View>
    </View>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <View className="flex-row items-center">
      <View className={`mr-1.5 h-2 w-2 rounded-full ${className}`} />
      <Text className="font-bold text-xs text-black/50">{label}</Text>
    </View>
  );
}

function buildCalendarCells(
  year: number,
  month: number,
  days: ReportCalendarDay[],
) {
  const firstDate = new Date(year, month - 1, 1);
  const mondayBasedFirstDay = (firstDate.getDay() + 6) % 7;
  const cells: Array<ReportCalendarDay | null> = Array.from(
    { length: mondayBasedFirstDay },
    () => null,
  );

  return [...cells, ...days];
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default ReportCalendar;
