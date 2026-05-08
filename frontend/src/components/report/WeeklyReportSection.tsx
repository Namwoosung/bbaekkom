import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type {
  DevelopmentBarsProps,
  EmotionBarProps,
  EmotionDonutProps,
  ParentingGuideCardProps,
  ParentingGuide,
  ParentingGuideStep,
  WeeklyReportSectionProps,
} from '../../types/report';
import { formatEmotionName } from '../../utils/report/formatEmotionName';
import WordCloud from './WordCloud';

const EMOTION_COLORS = ['#FFD21E', '#66D4FF', '#FF859F', '#A9E241'];
const EMOTION_COLOR_CLASSES = [
  'bg-profile-yellow',
  'bg-profile-blue',
  'bg-button-pink',
  'bg-profile-green',
];

function WeeklyReportSection({ report }: WeeklyReportSectionProps) {
  const parentingSummary = getSummaryText(
    report.parentingRecommendation.parentingRecommendationSummary,
  );
  const parentingGuides = Array.isArray(
    report.parentingRecommendation.parentingGuides,
  )
    ? report.parentingRecommendation.parentingGuides
    : [];
  const emotionScores = Array.isArray(report.emotionState.emotionScores)
    ? report.emotionState.emotionScores
    : [];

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
          <WordCloud
            words={Array.isArray(report.keywords.topWords) ? report.keywords.topWords : []}
          />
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
          <EmotionDonut scores={emotionScores} />
          <View className="ml-5 flex-1 gap-3">
            {emotionScores.map((emotion, index) => (
              <View key={emotion.emotionName}>
                <View className="mb-1 flex-row items-center">
                  <View className="flex-row items-center">
                    <View
                      className={`mr-2 h-3 w-3 rounded-full ${
                        EMOTION_COLOR_CLASSES[
                          index % EMOTION_COLOR_CLASSES.length
                        ]
                      }`}
                    />
                    <Text className="font-bold text-sm text-black">
                      {formatEmotionName(emotion.emotionName)}
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center">
                  <View className="flex-1">
                    <EmotionBar
                      color={EMOTION_COLORS[index % EMOTION_COLORS.length]}
                      score={emotion.score}
                    />
                  </View>
                  <Text className="ml-3 min-w-10 -translate-x-2 text-right font-bold text-sm text-black/50">
                    {formatEmotionPercent(emotion.score)}
                  </Text>
                </View>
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
          아이 발달 분석
        </Text>
        <Text className="mt-1 font-bold text-sm text-black/50">
          전문적인 언어 발달 지표를 기준으로 측정했어요
        </Text>
        <DevelopmentBars report={report} />
        <View className="mt-6 rounded-2xl bg-background-base px-4 py-4">
          <Text className="font-regular text-base leading-6 text-black/70">
          {getSummaryText(report.developmentStatus.developmentSummary)}
          </Text>
        </View>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <View className="mb-4">
          <Text className="font-extrabold text-lg text-black">육아 가이드</Text>
          <Text className="mt-1 font-bold text-sm text-black/50">
            우리 아이를 위한 맞춤 가이드예요
          </Text>
        </View>

        {parentingSummary ? (
          <View className="mb-6 rounded-2xl bg-background-base px-4 py-4">
            <View className="mb-2 flex-row items-center gap-1.5">
              <View className="h-1.5 w-1.5 rounded-full bg-primary" />
              <Text className="font-extrabold text-xs text-black/40">
                가이드 요약
              </Text>
            </View>
            <Text className="font-regular text-base leading-6 text-black/70">
              {parentingSummary}
            </Text>
          </View>
        ) : null}

        <View className="gap-4">
          {parentingGuides.map((guide, index) => (
            <ParentingGuideCard
              key={`${guide.category}-${index}`}
              guide={guide}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

function ParentingGuideCard({ guide }: ParentingGuideCardProps) {
  const content = normalizeGuideContent(guide.content);
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  const isEducation = guide.category === 'EDUCATION';
  const badgeBg = isEducation ? 'bg-button-pink' : 'bg-button-blue';

  const toggleStep = (stepNumber: number) => {
    setExpandedStep((prev) => (prev === stepNumber ? null : stepNumber));
  };

  return (
    <View className="rounded-3xl bg-background-base p-5">
      <View className="mb-5 flex-row items-center gap-2">
        <View className={`h-5 w-1.5 rounded-full ${badgeBg}`} />
        <Text className="font-extrabold text-[17px] text-black">
          {getGuideLabel(guide.category)} 솔루션
        </Text>
      </View>

      {content.observation ? (
        <View className="mb-5 rounded-2xl bg-white px-4 py-3.5 shadow-sm">
          <View className="mb-2 flex-row items-center">
            <View className="mr-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
            <Text className="font-extrabold text-xs text-black/40">
              관찰된 모습
            </Text>
          </View>
          <Text className="font-bold text-sm leading-6 text-black/80">
            {content.observation}
          </Text>
        </View>
      ) : null}

      {content.guides.length > 0 ? (
        <View className="gap-3 px-1">
          {content.guides.map((step) => {
            const isExpanded = expandedStep === step.step;
            return (
              <View
                key={`${guide.category}-${step.step}-${step.title}`}
                className="overflow-hidden rounded-2xl bg-white shadow-sm"
              >
                <Pressable
                  onPress={() => toggleStep(step.step)}
                  className="flex-row items-center px-4 py-4"
                >
                  <View className="mr-3 h-6 w-6 items-center justify-center rounded-full bg-primary">
                    <Text className="font-extrabold text-xs text-black">
                      {step.step}
                    </Text>
                  </View>
                  <View className="flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                    <Text className="font-extrabold text-[15px] text-black">
                      {step.title}
                    </Text>
                    {step.timing ? (
                      <View className="rounded-md bg-black/5 px-1.5 py-0.5">
                        <Text className="font-extrabold text-[10px] text-black/50">
                          {step.timing}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View className="ml-2">
                    <Text className="font-bold text-[10px] text-black/30">
                      {isExpanded ? '▲' : '▼'}
                    </Text>
                  </View>
                </Pressable>

                {isExpanded ? (
                  <View className="border-t border-black/5 bg-background-base/20 px-4 pb-4 pt-3">
                    <Text className="font-regular text-sm leading-6 text-black/70">
                      {step.description}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function EmotionDonut({ scores }: EmotionDonutProps) {
  const validScores = scores.filter((score) => Number.isFinite(score.score));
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
        {validScores.map((score, index) => {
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

function EmotionBar({ color, score }: EmotionBarProps) {
  const normalizedScore = Number.isFinite(score) ? score : 0;
  const width = Math.max(8, Math.round(normalizedScore * 140));

  return (
    <Svg width="100%" height={8} viewBox="0 0 140 8">
      <Rect width="140" height="8" rx="4" fill="#EAEAEB" />
      <Rect width={width} height={8} rx="4" fill={color} />
    </Svg>
  );
}

function DevelopmentBars({ report }: DevelopmentBarsProps) {
  const { mluScore, sentenceCompletenessPct, contextUnderstandingScore } =
    report.developmentStatus;

  const formatMlu = (val: number) => (val >= 10 ? '10+' : val.toFixed(1));
  const formatPct = (val: number) => val.toFixed(1) + '%';
  const formatScore = (val: number) => val.toFixed(1) + ' / 5.0';

  const metrics = [
    {
      id: 'mlu',
      title: '표현력 지수 (MLU)',
      desc: '한 번 말할 때 평균적으로 사용하는 단어의 개수',
      valueStr: formatMlu(mluScore) + ' 단어',
      percent: Math.min(100, (mluScore / 10) * 100),
      barColor: 'bg-button-yellow',
    },
    {
      id: 'completeness',
      title: '문장 완성도',
      desc: '대화 중 문법적으로 완전한 형태의 문장을 구사한 비율',
      valueStr: formatPct(sentenceCompletenessPct),
      percent: Math.min(100, sentenceCompletenessPct),
      barColor: 'bg-button-blue',
    },
    {
      id: 'context',
      title: '맥락 이해도',
      desc: '대화의 맥락을 정확하게 파악하고 반응한 점수',
      valueStr: formatScore(contextUnderstandingScore),
      percent: Math.min(100, (contextUnderstandingScore / 5) * 100),
      barColor: 'bg-button-green',
    },
  ];

  return (
    <View className="mt-6 gap-6">
      {metrics.map((m) => (
        <View key={m.id}>
          <View className="mb-2.5 flex-row items-end justify-between">
            <View className="flex-1 pr-4">
              <View className="mb-1 flex-row items-center gap-1.5">
                <View className={`h-2 w-2 rounded-full ${m.barColor}`} />
                <Text className="font-extrabold text-[15px] text-black">
                  {m.title}
                </Text>
              </View>
              <Text className="font-regular text-sm leading-5 text-black/50">
                {m.desc}
              </Text>
            </View>
            <Text className="font-extrabold text-lg text-black">
              {m.valueStr}
            </Text>
          </View>
          <View className="h-3.5 w-full overflow-hidden rounded-full bg-background-gray">
            <View
              className={`h-full rounded-full ${m.barColor}`}
              style={{ width: `${m.percent}%` }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

function formatPeriod(start: string, end: string) {
  return `${start.replace(/-/g, '.')} - ${end.replace(/-/g, '.')}`;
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
  const totalSeconds = Number.isFinite(Number(seconds)) ? Number(seconds) : 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}시간 ${minutes}분`;
  return `${Math.max(1, minutes)}분`;
}

function getSummaryText(value: unknown) {
  if (typeof value === 'string') {
    return value;
  }

  if (isSummaryObject(value)) {
    return (
      value.observation ?? value.guides?.map(getGuideDescription).join('\n') ?? ''
    );
  }

  return '';
}

function isSummaryObject(
  value: unknown,
): value is { observation?: string; guides?: unknown[] } {
  return Boolean(value && typeof value === 'object');
}

function normalizeGuideContent(content: ParentingGuide['content'] | null | undefined) {
  if (typeof content === 'string') {
    return {
      observation: content,
      guides: [],
    };
  }

  if (!content || typeof content !== 'object') {
    return {
      observation: '',
      guides: [],
    };
  }

  return {
    observation: typeof content.observation === 'string' ? content.observation : '',
    guides: Array.isArray(content.guides)
      ? content.guides.map(normalizeGuideStep)
      : [],
  };
}

function normalizeGuideStep(step: ParentingGuideStep | Record<string, unknown>): ParentingGuideStep {
  return {
    step: Number.isFinite(Number(step.step)) ? Number(step.step) : 0,
    title: typeof step.title === 'string' ? step.title : '',
    timing: typeof step.timing === 'string' ? step.timing : '',
    description:
      typeof step.description === 'string' ? step.description : '',
  };
}

function getGuideDescription(guide: unknown) {
  if (typeof guide === 'string') {
    return guide;
  }

  if (guide && typeof guide === 'object') {
    const guideRecord = guide as Record<string, unknown>;

    if (typeof guideRecord.description === 'string') {
      return guideRecord.description;
    }

    if (typeof guideRecord.content === 'string') {
      return guideRecord.content;
    }
  }

  return '';
}

export default WeeklyReportSection;
