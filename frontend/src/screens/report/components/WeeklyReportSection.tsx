import { Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import WordCloud from '../../../components/report/WordCloud';
import type { EmotionScore, ParentingGuide, WeeklyReportDetail } from '../../../types/report';

const EMOTION_COLORS = ['#FFD21E', '#66D4FF', '#FF859F', '#A9E241'];
const EMOTION_COLOR_CLASSES = [
  'bg-profile-yellow',
  'bg-profile-blue',
  'bg-button-pink',
  'bg-profile-green',
];

function WeeklyReportSection({ report }: { report: WeeklyReportDetail }) {
  const parentingSummary = getSummaryText(
    report.parentingRecommendation.parentingRecommendationSummary,
  );
  const parentingGuides = getParentingGuides(report);

  return (
    <View className="gap-5">
      <View className="items-center px-2">
        <Text className="font-bold text-lg text-black/50">
          {formatPeriod(report.periodStartDate, report.periodEndDate)}
        </Text>
      </View>

      <View className="rounded-3xl bg-white px-2 py-5 shadow-sm">
        <View className="flex-row flex-wrap">
          <View className="w-1/2 items-center border-b border-r border-black/5 pb-5 pt-2">
            <Text className="font-bold text-sm text-black/40">대화 횟수</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">
              {report.totalChatSessions}회
            </Text>
          </View>
          <View className="w-1/2 items-center border-b border-black/5 pb-5 pt-2">
            <Text className="font-bold text-sm text-black/40">대화 시간</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">
              {formatDuration(report.totalChatDurationSeconds)}
            </Text>
          </View>
          <View className="w-1/2 items-center border-r border-black/5 pb-2 pt-5">
            <Text className="font-bold text-sm text-black/40">
              우리 아이 생후
            </Text>
            <Text className="mt-1 font-extrabold text-xl text-black">
              {Math.floor(report.daysAfterBirth / 30.4375)}개월
            </Text>
          </View>
          <View className="w-1/2 items-center pb-2 pt-5">
            <Text className="font-bold text-sm text-black/40">
              당시 발달 단계
            </Text>
            <Text className="mt-1 font-extrabold text-xl text-black">
              {report.developmentLevelSnapshot}단계
            </Text>
          </View>
        </View>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">
          자주 사용하는 단어
        </Text>
        <View className="mt-4 min-h-48">
          <WordCloud words={report.keywords.topWords} />
        </View>
        <Text className="mt-2 text-center font-bold text-sm text-black/50">
          이번 주 총 {report.keywords.totalWordSpoken}개의 단어를 사용했어요
        </Text>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">감정 분포</Text>
        <Text className="mt-1 font-bold text-sm text-black/50">
          모든 발화를 분석한 감정 점수예요
        </Text>
        <View className="mt-4 flex-row items-center">
          <EmotionDonut scores={report.emotionState.emotionScores} />
          <View className="ml-5 flex-1 gap-3">
            {report.emotionState.emotionScores.map((emotion, index) => (
              <View key={emotion.emotionName}>
                <View className="mb-1 flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <View
                      className={`mr-2 h-3 w-3 rounded-full ${
                        EMOTION_COLOR_CLASSES[
                          index % EMOTION_COLOR_CLASSES.length
                        ]
                      }`}
                    />
                    <Text className="font-bold text-sm text-black">
                      {emotion.emotionName}
                    </Text>
                  </View>
                  <Text className="font-bold text-sm text-black/50">
                    {formatEmotionPercent(emotion.score)}
                  </Text>
                </View>
                <EmotionBar
                  color={EMOTION_COLORS[index % EMOTION_COLORS.length]}
                  score={emotion.score}
                />
              </View>
            ))}
          </View>
        </View>
        <View className="mt-8 rounded-2xl bg-background-base px-4 py-4">
          <Text className="font-regular text-base leading-6 text-black/70">
            {getSummaryText(report.emotionState.emotionSummary)}
          </Text>
        </View>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">
          아이 발달 정도
        </Text>
        <DevelopmentBars report={report} />
        <Text className="mt-4 font-regular text-base leading-6 text-black/70">
          {getSummaryText(report.developmentStatus.developmentSummary)}
        </Text>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">육아 가이드</Text>
        <Text className="mt-3 font-bold text-base leading-6 text-black">
          {parentingSummary}
        </Text>
        <View className="mt-4 gap-3">
          {parentingGuides.map((guide, index) => (
            <View
              key={`${guide.category}-${guide.content}-${index}`}
              className="rounded-2xl bg-background-base p-4"
            >
              <Text className="font-extrabold text-sm text-secondary">
                {getGuideLabel(guide.category)}
              </Text>
              <Text className="mt-2 font-regular text-base leading-6 text-black/70">
                {guide.content}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function EmotionDonut({ scores }: { scores: EmotionScore[] }) {
  const radius = 40;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <Svg width={112} height={112} viewBox="0 0 112 112">
      <Circle
        cx="56"
        cy="56"
        r={radius}
        stroke="#EAEAEB"
        strokeWidth={strokeWidth}
        fill="none"
      />
      <G rotation="-90" origin="56, 56">
        {scores.map((score, index) => {
          const dashLength = circumference * score.score;
          const dashOffset = -offset;
          offset += dashLength;

          return (
            <Circle
              key={score.emotionName}
              cx="56"
              cy="56"
              r={radius}
              stroke={EMOTION_COLORS[index % EMOTION_COLORS.length]}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dashLength} ${circumference - dashLength}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
      </G>
      <G x={36} y={36}>
        <Circle cx="13" cy="16" r="2.5" fill="#555555" />
        <Circle cx="27" cy="16" r="2.5" fill="#555555" />
        <Circle cx="9" cy="21" r="3.5" fill="#FF859F" opacity="0.3" />
        <Circle cx="31" cy="21" r="3.5" fill="#FF859F" opacity="0.3" />
        <Path
          d="M14 23 Q20 29 26 23"
          stroke="#555555"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
      </G>
    </Svg>
  );
}

function EmotionBar({ color, score }: { color: string; score: number }) {
  const width = Math.max(8, Math.round(score * 140));

  return (
    <Svg width="100%" height={8} viewBox="0 0 140 8">
      <Rect width="140" height="8" rx="4" fill="#EAEAEB" />
      <Rect width={width} height="8" rx="4" fill={color} />
    </Svg>
  );
}

function DevelopmentBars({ report }: { report: WeeklyReportDetail }) {
  const bars = [
    {
      label: '표현',
      value: report.developmentStatus.mluScore,
      max: 6,
      color: '#FFD21E',
    },
    {
      label: '문장',
      value: report.developmentStatus.sentenceCompletenessPct,
      max: 100,
      color: '#66D4FF',
    },
    {
      label: '이해',
      value: report.developmentStatus.contextUnderstandingScore,
      max: 5,
      color: '#A9E241',
    },
    {
      label: '단계',
      value: report.developmentLevelSnapshot,
      max: 5,
      color: '#FF859F',
    },
  ];

  return (
    <View className="mt-4">
      <Svg width="100%" height={170} viewBox="0 0 320 170">
        {[0, 1, 2].map((index) => (
          <Path
            key={index}
            d={`M20 ${32 + index * 45}H300`}
            stroke="#EAEAEB"
            strokeDasharray="4 6"
            strokeWidth="1"
          />
        ))}
        {bars.map((bar, index) => {
          const barHeight = Math.max(14, (bar.value / bar.max) * 108);
          const x = 42 + index * 72;
          const y = 128 - barHeight;

          return (
            <G key={bar.label}>
              <Rect
                x={x}
                y={y}
                width="34"
                height={barHeight}
                rx="17"
                fill={bar.color}
              />
              <SvgText
                x={x + 17}
                y="153"
                fill="#111111"
                fontSize="13"
                fontWeight="700"
                textAnchor="middle"
              >
                {bar.label}
              </SvgText>
              <SvgText
                x={x + 17}
                y={Math.max(18, y - 8)}
                fill="#555555"
                fontSize="11"
                fontWeight="700"
                textAnchor="middle"
              >
                {formatBarValue(bar.value)}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

function formatPeriod(start: string, end: string) {
  return `${start.replace(/-/g, '.')} - ${end.replace(/-/g, '.')}`;
}

function formatBarValue(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatEmotionPercent(score: number) {
  return `${Math.round(score * 100)}%`;
}

function getGuideLabel(category: string) {
  if (category === 'COMMUNICATION') {
    return '대화';
  }

  if (category === 'EDUCATION') {
    return '교육';
  }

  return '가이드';
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}시간 ${minutes}분`;
  return `${Math.max(1, minutes)}분`;
}

function getSummaryText(value: unknown) {
  if (typeof value === 'string') {
    return value;
  }

  if (isSummaryObject(value)) {
    return value.observation ?? value.guides?.map(getGuideContent).join('\n') ?? '';
  }

  return '';
}

function getParentingGuides(report: WeeklyReportDetail): ParentingGuide[] {
  const rawGuides = report.parentingRecommendation.parentingGuides;

  if (Array.isArray(rawGuides) && rawGuides.length > 0) {
    return rawGuides.map(normalizeGuide);
  }

  const rawSummary = report.parentingRecommendation.parentingRecommendationSummary;

  if (isSummaryObject(rawSummary) && Array.isArray(rawSummary.guides)) {
    return rawSummary.guides.map((guide, index) =>
      normalizeGuide({
        category: index === 0 ? 'COMMUNICATION' : 'EDUCATION',
        content: getGuideContent(guide),
      }),
    );
  }

  return [];
}

function normalizeGuide(guide: unknown): ParentingGuide {
  if (typeof guide === 'string') {
    return {
      category: 'GUIDE',
      content: guide,
    };
  }

  if (guide && typeof guide === 'object') {
    const guideRecord = guide as Record<string, unknown>;

    return {
      category:
        typeof guideRecord.category === 'string' ? guideRecord.category : 'GUIDE',
      content: getGuideContent(guide),
    };
  }

  return {
    category: 'GUIDE',
    content: '',
  };
}

function getGuideContent(guide: unknown) {
  if (typeof guide === 'string') {
    return guide;
  }

  if (guide && typeof guide === 'object') {
    const guideRecord = guide as Record<string, unknown>;

    if (typeof guideRecord.content === 'string') {
      return guideRecord.content;
    }

    if (typeof guideRecord.guide === 'string') {
      return guideRecord.guide;
    }
  }

  return '';
}

function isSummaryObject(
  value: unknown,
): value is { observation?: string; guides?: unknown[] } {
  return Boolean(value && typeof value === 'object');
}

export default WeeklyReportSection;
