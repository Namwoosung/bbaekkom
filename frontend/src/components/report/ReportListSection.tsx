import { Image, Pressable, Text, View } from 'react-native';
import type {
  ChatReportCardProps,
  ReportListSectionProps,
  WeeklyReportCardProps,
} from '../../types/report';
import CupCharacter from '../../assets/images/collection/CupCharacter';
import ProfileAvatar from '../mypage/ProfileAvatar';

function ReportListSection({
  report,
  profileColorTone = 'yellow',
  profileName = '우리 아이',
  onChatReportPress,
  onWeeklyReportPress,
}: ReportListSectionProps) {
  const weeklyReport = report.weeklyReport;
  const hasReports = report.dailyReports.length > 0 || Boolean(weeklyReport);
  const reportCount = report.dailyReports.length + (weeklyReport ? 1 : 0);
  const dateParts = getDateParts(report.date);

  return (
    <View className="mt-5 rounded-3xl bg-white px-5 py-5 shadow-sm">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <View className="h-16 w-16 items-center justify-center rounded-2xl bg-background-base">
            <Text className="font-extrabold text-xs text-black/50">
              {dateParts.month}월
            </Text>
            <Text className="font-extrabold text-3xl text-black">
              {dateParts.day}
            </Text>
          </View>
          <View className="ml-4">
            <Text className="font-extrabold text-xl text-black">
              이날의 기록
            </Text>
            <Text className="mt-1 font-bold text-sm text-black/45">
              아이와 나눈 시간을 모았어요
            </Text>
          </View>
        </View>
        {hasReports ? (
          <View className="rounded-full bg-background-base px-3.5 py-2">
            <Text className="font-extrabold text-sm text-black/50">
              {reportCount}개
            </Text>
          </View>
        ) : null}
      </View>

      {hasReports ? (
        <View className="mt-5 gap-3">
          {weeklyReport && (
            <WeeklyReportCard
              report={weeklyReport}
              profileColorTone={profileColorTone}
              profileName={profileName}
              onPress={() => onWeeklyReportPress(weeklyReport.reportId)}
            />
          )}

          {report.dailyReports.map((item) => (
            <ChatReportCard
              key={item.chatSessionId}
              item={item}
              onPress={() => onChatReportPress(item.chatSessionId)}
            />
          ))}
        </View>
      ) : (
        <View className="mt-6 items-center rounded-3xl bg-background-base px-4 py-10">
          <CupCharacter size={92} />
          <Text className="mt-5 text-center font-extrabold text-2xl text-black">
            이날은 아직 리포트가 없어요
          </Text>
          <Text className="mt-3 text-center font-bold text-base leading-6 text-black/50">
            달력에서 점이 있는 날짜를 누르면 대화 요약을 볼 수 있어요.
          </Text>
        </View>
      )}
    </View>
  );
}

function WeeklyReportCard({
  report,
  profileColorTone,
  profileName,
  onPress,
}: WeeklyReportCardProps) {
  return (
    <Pressable
      accessibilityLabel="주간 리포트 보기"
      accessibilityRole="button"
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          className={`rounded-2xl bg-background-base px-4 py-3.5 ${
            pressed ? 'opacity-80' : 'opacity-100'
          }`}
        >
          <View className="mb-3 border-b border-black/5 pb-2">
            <Text className="font-extrabold text-base text-black/60">
              {formatRange(report.periodStartDate, report.periodEndDate)}
            </Text>
          </View>

          <View className="flex-row items-center">
            <View className="h-14 w-14 items-center justify-center">
              <ProfileAvatar colorTone={profileColorTone} size={56} />
            </View>
            <View className="ml-3 flex-1">
              <Text className="font-extrabold text-lg text-black">
                {profileName}의 일주일 성장노트
              </Text>
              <Text className="mt-1 font-bold text-sm text-black/60">
                대화 {formatChatSessions(report.totalChatSessions)} · 총{' '}
                {formatSeconds(report.totalChatDurationSeconds)}
              </Text>
            </View>
            <Text className="font-extrabold text-2xl text-black/30">›</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

function ChatReportCard({ item, onPress }: ChatReportCardProps) {
  return (
    <Pressable
      accessibilityLabel={`${item.characterName} 대화 리포트 보기`}
      accessibilityRole="button"
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          className={`rounded-2xl bg-background-base p-4 ${
            pressed ? 'opacity-80' : 'opacity-100'
          }`}
        >
          <View className="flex-row items-center">
            {item.characterImageUrl ? (
              <Image
                className="h-14 w-14 rounded-full bg-white"
                source={{ uri: item.characterImageUrl }}
              />
            ) : (
              <CupCharacter size={56} />
            )}
            <View className="ml-3 flex-1">
              <Text className="font-extrabold text-lg text-black">
                <Text className="text-secondary">{item.characterName}</Text>와
                대화했어요
              </Text>
              <Text className="mt-1 font-bold text-sm text-black/50">
                대화 시간 {formatDuration(item.startedAt, item.endedAt)}
              </Text>
            </View>
            <Text className="font-extrabold text-2xl text-black/30">›</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

function getDateParts(date: string) {
  const [, month, day] = date.split('-');

  return {
    month: Number(month),
    day: Number(day),
  };
}

function formatRange(start: string, end: string) {
  return `${start.slice(5).replace('-', '.')} - ${end.slice(5).replace('-', '.')}`;
}

function formatDuration(startedAt: string, endedAt: string) {
  const started = new Date(startedAt).getTime();
  const ended = new Date(endedAt).getTime();
  const minutes = Math.max(1, Math.round((ended - started) / 1000 / 60));

  return `${minutes}분`;
}

function formatChatSessions(value: number | string | null | undefined) {
  const count = Number(value ?? 0);

  return `${Number.isFinite(count) ? count : 0}회`;
}

function formatSeconds(value: number | string | null | undefined) {
  const seconds = Number(value ?? 0);

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0분';
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);

  if (hours > 0 && minutes > 0) {
    return `${hours}시간 ${minutes}분`;
  }

  if (hours > 0) {
    return `${hours}시간`;
  }

  return `${Math.max(1, minutes)}분`;
}

export default ReportListSection;
