import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Image,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type {
  DevelopmentBarsProps,
  EmotionBarProps,
  EmotionDonutProps,
  ParentingGuideCardProps,
  ParentingGuide,
  ParentingGuideStep,
  WeeklyReportDetail,
  WeeklyReportSectionProps,
} from '../../types/report';
import { formatEmotionName } from '../../utils/report/formatEmotionName';
import { formatReportDurationSeconds } from '../../utils/report/formatReportDuration';
import WordCloud from './WordCloud';

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

const TEACHER_MASCOT_CARD_IMAGE = require('../../assets/images/mascot/mascot-teacher-card.webp');
const REPORT_COVER_BACKGROUND_IMAGE = require('../../assets/images/report/background.webp');
const REPORT_COVER_HIGHLIGHT_IMAGE = require('../../assets/images/report/highlights.webp');

const REPORT_COVER_TITLE_FONT = Platform.select({
  ios: 'Cafe24 Ssurround OTF Bold',
  android: 'Cafe24Ssurround',
  default: 'Cafe24Ssurround',
});

const REPORT_COVER_ROUND_FONT = Platform.select({
  ios: 'NanumSquareRoundOTF ExtraBold',
  android: 'NanumSquareRoundOTFEB',
  default: 'NanumSquareRoundOTFEB',
});

const COVER_TITLE_HIGHLIGHT_STYLE = {
  height: 187,
  left: -63,
  top: -23,
  width: 280,
} as const;

const COVER_MASCOT_CARD_STYLE = {
  height: 314,
  width: 486,
} as const;

const COVER_TITLE_TEXT_STYLE = {
  fontFamily: REPORT_COVER_TITLE_FONT,
  fontSize: 35,
  lineHeight: 40,
  textShadowColor: '#000000',
  textShadowOffset: { width: 0.7, height: 0 },
  textShadowRadius: 0,
} as const;

const COVER_STAT_LABEL_TEXT_STYLE = {
  fontFamily: REPORT_COVER_ROUND_FONT,
} as const;

const COVER_STAT_VALUE_TEXT_STYLE = {
  fontFamily: REPORT_COVER_TITLE_FONT,
  lineHeight: 33,
} as const;

const EMOTION_COLORS = ['#FFD21E', '#66D4FF', '#FF859F', '#A9E241'];
const EMOTION_COLOR_CLASSES = [
  'bg-profile-yellow',
  'bg-profile-blue',
  'bg-button-pink',
  'bg-profile-green',
];

function SummaryLines({
  lines,
  textClassName = 'font-regular text-base leading-6 text-black/70',
}: {
  lines: string[];
  textClassName?: string;
}) {
  if (lines.length === 0) {
    return null;
  }

  return (
    <View className="gap-2">
      {lines.map((line, index) => (
        <View key={`${line}-${index}`} className="flex-row">
          <Text className="mr-2 text-sm font-extrabold leading-6 text-black/30">
            {index + 1}
          </Text>
          <Text className={`flex-1 ${textClassName}`}>{line}</Text>
        </View>
      ))}
    </View>
  );
}

function WeeklyReportSection({ report }: WeeklyReportSectionProps) {
  const { width } = useWindowDimensions();
  const [currentPage, setCurrentPage] = useState(0);
  const scrollX = useSharedValue(0);
  const pageWidth = Math.max(width - 48, 1);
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
  const guidePages = parentingGuides.length
    ? parentingGuides.map((guide, index) => ({
        key: `${guide.category}-${index}`,
        title: `${getGuideLabel(guide.category)} 가이드`,
        subtitle:
          guide.category === 'EDUCATION'
            ? '관심과 배움을 넓혀주는 놀이를 모았어요'
            : '아이와 더 편하게 이야기하는 방법이에요',
        guide,
      }))
    : [
        {
          key: 'guide-empty',
          title: '육아 가이드',
          subtitle: '우리 아이를 위한 맞춤 가이드예요',
          guide: null,
        },
      ];
  const pages = [
    { key: 'cover', title: '표지' },
    { key: 'keywords', title: '이번 주 단어' },
    { key: 'emotion', title: '감정 흐름' },
    { key: 'development', title: '발달 기록' },
    ...guidePages,
  ];

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    setCurrentPage(Math.round(event.nativeEvent.contentOffset.x / pageWidth));
  };

  return (
    <View>
      <AnimatedScrollView
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={handleMomentumEnd}
      >
        <WeeklyReportPage index={0} pageWidth={pageWidth} scrollX={scrollX}>
          <WeeklyReportCover report={report} />
        </WeeklyReportPage>

        <WeeklyReportPage index={1} pageWidth={pageWidth} scrollX={scrollX}>
          <ReportPageShell title="이번 주 단어">
            <View className="mt-5 min-h-48">
              <WordCloud
                words={
                  Array.isArray(report.keywords.topWords)
                    ? report.keywords.topWords
                    : []
                }
              />
            </View>
            <Text className="mt-4 text-center text-sm font-bold text-black/50">
              이번 주 총 {report.keywords.totalWordSpoken}개의 단어를 사용했어요
            </Text>
          </ReportPageShell>
        </WeeklyReportPage>

        <WeeklyReportPage index={2} pageWidth={pageWidth} scrollX={scrollX}>
          <ReportPageShell title="감정 흐름">
            <Text className="mt-1 text-sm font-bold text-black/50">
              모든 발화를 분석한 감정 점수예요
            </Text>
            <View className="mt-5 flex-row items-center">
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
                        <Text className="text-sm font-bold text-black">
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
                      <Text className="ml-3 min-w-10 -translate-x-2 text-right text-sm font-bold text-black/50">
                        {formatEmotionPercent(emotion.score)}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
            <View className="mt-8 rounded-2xl bg-background-base px-4 py-4">
              <SummaryLines
                lines={getSummaryLines(report.emotionState.emotionSummary)}
              />
            </View>
          </ReportPageShell>
        </WeeklyReportPage>

        <WeeklyReportPage index={3} pageWidth={pageWidth} scrollX={scrollX}>
          <ReportPageShell title="발달 기록">
            <Text className="mt-1 text-sm font-bold text-black/50">
              전문적인 언어 발달 지표를 기준으로 측정했어요
            </Text>
            <DevelopmentBars report={report} />
            <View className="mt-6 rounded-2xl bg-background-base px-4 py-4">
              <SummaryLines
                lines={getSummaryLines(
                  report.developmentStatus.developmentSummary,
                )}
              />
            </View>
          </ReportPageShell>
        </WeeklyReportPage>

        {guidePages.map((page, pageIndex) => (
          <WeeklyReportPage
            key={page.key}
            index={pageIndex + 4}
            pageWidth={pageWidth}
            scrollX={scrollX}
          >
            <ReportPageShell title={page.title}>
              <Text className="mt-1 text-sm font-bold text-black/50">
                {page.subtitle}
              </Text>
              {pageIndex === 0 && parentingSummary ? (
                <View className="mt-5 rounded-2xl bg-background-base px-4 py-4">
                  <View className="mb-2 flex-row items-center gap-1.5">
                    <View className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <Text className="text-xs font-extrabold text-black/40">
                      가이드 요약
                    </Text>
                  </View>
                  <SummaryLines lines={getSummaryLines(parentingSummary)} />
                </View>
              ) : null}
              {page.guide ? (
                <View className="mt-5">
                  <ParentingGuideCard guide={page.guide} />
                </View>
              ) : null}
            </ReportPageShell>
          </WeeklyReportPage>
        ))}
      </AnimatedScrollView>

      <View className="mt-4 flex-row items-center justify-center gap-2">
        {pages.map((page, index) => (
          <View
            key={page.key}
            className={`h-2 rounded-full ${
              currentPage === index ? 'w-6 bg-primary' : 'w-2 bg-black/15'
            }`}
          />
        ))}
      </View>
    </View>
  );
}

function WeeklyReportCover({ report }: { report: WeeklyReportDetail }) {
  return (
    <ImageBackground
      source={REPORT_COVER_BACKGROUND_IMAGE}
      className="overflow-hidden rounded-2xl px-6 pb-7 pt-7 shadow-sm"
      imageClassName="rounded-2xl"
      resizeMode="stretch"
    >
      <View className="items-center">
        <Image
          source={TEACHER_MASCOT_CARD_IMAGE}
          resizeMode="contain"
          style={COVER_MASCOT_CARD_STYLE}
        />
      </View>

      <View className="mt-6">
        <Text className="text-xl font-extrabold text-black/60">
          {formatPeriod(report.periodStartDate, report.periodEndDate)}
        </Text>
        <View className="mt-4 h-28 w-full overflow-visible">
          <Image
            source={REPORT_COVER_HIGHLIGHT_IMAGE}
            className="absolute"
            resizeMode="contain"
            style={COVER_TITLE_HIGHLIGHT_STYLE}
          />
          <Text
            className="absolute left-0 top-0 text-black"
            style={COVER_TITLE_TEXT_STYLE}
          >
            이번 주{'\n'}성장노트
          </Text>
        </View>
      </View>

      <View className="mt-7 flex-row gap-3">
        <CoverStatItem
          label="대화"
          value={`${report.totalChatSessions}회`}
          variant="chat"
        />
        <CoverStatItem
          label="대화 시간"
          value={formatReportDurationSeconds(report.totalChatDurationSeconds)}
          variant="time"
        />
      </View>

      <CoverNextArrow />
    </ImageBackground>
  );
}

function CoverStatItem({
  label,
  value,
  variant,
}: {
  label: string;
  value: string;
  variant: 'chat' | 'time';
}) {
  return (
    <View className="relative flex-1 overflow-hidden rounded-2xl bg-white px-4 pb-6 pt-3 shadow-sm">
      <View className="flex-row items-center">
        <CoverStatIcon variant={variant} />
        <Text
          className="ml-2 text-sm text-black/40"
          style={COVER_STAT_LABEL_TEXT_STYLE}
        >
          {label}
        </Text>
      </View>
      <Text
        className="mt-1 text-2xl text-[#111128]"
        style={COVER_STAT_VALUE_TEXT_STYLE}
      >
        {value}
      </Text>
      <CoverStatDecoration variant={variant} />
    </View>
  );
}

function CoverStatIcon({ variant }: { variant: 'chat' | 'time' }) {
  if (variant === 'time') {
    return (
      <Svg width={34} height={34} viewBox="0 0 30 30">
        <Circle cx="15" cy="15" r="13" fill="#EAF6FF" />
        <Circle
          cx="15"
          cy="15"
          r="10"
          fill="none"
          stroke="#9DCDF4"
          strokeWidth="3"
        />
        <Path
          d="M15 9 V16 L20 19"
          stroke="#9DCDF4"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    );
  }

  return (
    <Svg width={34} height={34} viewBox="0 0 30 30">
      <Path
        d="M4 7.5 C4 4.7 6.2 2.8 9.2 2.8 H20.8 C23.8 2.8 26 4.7 26 7.5 V14.7 C26 17.6 23.8 19.5 20.8 19.5 H12.2 L7 24 V19.1 C5.1 18.4 4 16.9 4 14.7 Z"
        fill="#DFF0FF"
      />
      <Circle cx="10.4" cy="11.2" r="2" fill="#7EA7D7" />
      <Circle cx="15" cy="11.2" r="2" fill="#7EA7D7" />
      <Circle cx="19.6" cy="11.2" r="2" fill="#7EA7D7" />
    </Svg>
  );
}

function CoverStatDecoration({ variant }: { variant: 'chat' | 'time' }) {
  return (
    <View className="absolute bottom-0 right-0">
      <Svg width={96} height={42} viewBox="0 0 96 42" fill="none">
        {variant === 'chat' ? (
          <>
            {/* 메인 잔디 */}
            <Path
              d="M30 42
                 C34 34 42 31 49 34
                 C52 24 64 23 69 32
                 C76 28 87 32 92 42
                 Z"
              fill="#A8CD63"
            />

            {/* 앞쪽 잔디 */}
            <Path
              d="M14 42
                 C18 37 25 35 30 38
                 C33 33 39 33 42 38
                 C48 35 54 37 57 42
                 Z"
              fill="#B8D975"
            />

            {/* 꽃 줄기 */}
            <Path
              d="M61 20V35"
              stroke="#A8CD63"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* 꽃잎 */}
            <Circle cx="61" cy="15" r="3.8" fill="#F2D655" />
            <Circle cx="61" cy="23" r="3.8" fill="#F2D655" />
            <Circle cx="53" cy="19" r="3.8" fill="#F2D655" />
            <Circle cx="69" cy="19" r="3.8" fill="#F2D655" />

            {/* 꽃 중심 */}
            <Circle cx="61" cy="19" r="3.2" fill="#FFFDF7" />
          </>
        ) : (
          <>
            {/* 뒤 메인 잔디 */}
            <Path
              d="M26 42
                 C31 34 42 32 49 37
                 C54 23 69 21 75 34
                 C82 30 89 33 92 42
                 Z"
              fill="#A8CD63"
            />

            {/* 앞 잔디 */}
            <Path
              d="M0 42
                 C5 38 12 36 18 39
                 C21 35 27 35 30 39
                 C35 37 40 38 44 42
                 Z"
              fill="#B8D975"
            />

            {/* 작은 새싹 */}
            <Path
              d="M66 41V24"
              stroke="#A8CD63"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* 왼쪽 잎 */}
            <Path
              d="M66 31
                 C58 29 54 25 52 20
                 C60 19 65 23 66 31Z"
              fill="#D6EE93"
            />

            {/* 오른쪽 잎 */}
            <Path
              d="M66 27
                 C73 25 78 21 80 16
                 C72 15 67 19 66 27Z"
              fill="#D6EE93"
            />

            {/* 위 새싹 */}
            <Path
              d="M66 20
                 C63 16 63 12 66 9
                 C69 12 69 16 66 20Z"
              fill="#D6EE93"
            />
          </>
        )}
      </Svg>
    </View>
  );
}

function CoverNextArrow() {
  return (
    <View className="mt-5 items-end">
      <View className="h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
        <Svg width={30} height={18} viewBox="0 0 30 18">
          <Path
            d="M2 9 H25 M18 2 L25 9 L18 16"
            stroke="#7EA7D7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </View>
    </View>
  );
}

function WeeklyReportPage({
  children,
  index,
  pageWidth,
  scrollX,
}: {
  children: ReactNode;
  index: number;
  pageWidth: number;
  scrollX: SharedValue<number>;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const progress = scrollX.value / pageWidth - index;

    return {
      width: pageWidth,
      opacity: interpolate(
        progress,
        [-1, 0, 1],
        [0.78, 1, 0.78],
        Extrapolation.CLAMP,
      ),
      transform: [
        { perspective: 1200 },
        {
          translateX: interpolate(
            progress,
            [-1, 0, 1],
            [-12, 0, 12],
            Extrapolation.CLAMP,
          ),
        },
        {
          rotateY: `${interpolate(
            progress,
            [-1, 0, 1],
            [8, 0, -8],
            Extrapolation.CLAMP,
          )}deg`,
        },
        {
          scale: interpolate(
            progress,
            [-1, 0, 1],
            [0.96, 1, 0.96],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  return (
    <Animated.View className="px-1" style={animatedStyle}>
      {children}
    </Animated.View>
  );
}

function ReportPageShell({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
      <View className="mb-5">
        <Text className="text-xl font-extrabold text-black">{title}</Text>
      </View>

      <View className="mt-5">{children}</View>
    </View>
  );
}

function ParentingGuideCard({ guide }: ParentingGuideCardProps) {
  const content = normalizeGuideContent(guide.content);
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  const isEducation = guide.category === 'EDUCATION';
  const badgeBg = isEducation ? 'bg-button-pink' : 'bg-button-blue';
  const dotBg = isEducation ? 'bg-button-pink' : 'bg-button-blue';

  const toggleStep = (stepNumber: number) => {
    setExpandedStep((prev) => (prev === stepNumber ? null : stepNumber));
  };

  return (
    <View className="rounded-3xl bg-background-base p-5">
      <View className="mb-5 flex-row items-center gap-2">
        <View className={`h-5 w-1.5 rounded-full ${badgeBg}`} />
        <Text className="text-[17px] font-extrabold text-black">
          {getGuideLabel(guide.category)} 솔루션
        </Text>
      </View>

      {content.observation ? (
        <View className="mb-5 rounded-2xl bg-white px-4 py-3.5 shadow-sm">
          <View className="mb-2 flex-row items-center">
            <View className="mr-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
            <Text className="text-xs font-extrabold text-black/40">
              관찰된 모습
            </Text>
          </View>
          <SummaryLines
            lines={getSummaryLines(content.observation)}
            textClassName="font-bold text-sm leading-6 text-black/80"
          />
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
                    <Text className="text-xs font-extrabold text-black">
                      {step.step}
                    </Text>
                  </View>
                  <View className="flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                    <Text className="text-[15px] font-extrabold text-black">
                      {step.title}
                    </Text>
                    {step.action ? (
                      <View className="rounded-md bg-black/5 px-1.5 py-0.5">
                        <Text className="text-[10px] font-extrabold text-black/50">
                          {step.action}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View className="ml-2">
                    <Text className="text-[10px] font-bold text-black/30">
                      {isExpanded ? '▲' : '▼'}
                    </Text>
                  </View>
                </Pressable>

                {isExpanded ? (
                  <View className="gap-3 border-t border-black/5 bg-background-base/20 px-4 pb-4 pt-3">
                    {step.details.map((detail, detailIndex) => {
                      const { label, body } = splitDetail(detail);

                      return (
                        <View
                          key={`${step.step}-${detailIndex}-${detail}`}
                          className="flex-row"
                        >
                          <View
                            className={`mr-2 mt-2 h-1.5 w-1.5 rounded-full ${dotBg}`}
                          />
                          <View className="flex-1">
                            {label ? (
                              <Text className="text-sm font-extrabold text-black/70">
                                {label}
                              </Text>
                            ) : null}
                            <Text className="font-regular text-sm leading-6 text-black/70">
                              {body}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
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
  const {
    mluScore,
    mluPeerAvgScore,
    sentenceCompletenessPct,
    contextUnderstandingScore,
  } = report.developmentStatus;

  const formatMlu = (val: number) => (val >= 10 ? '10+' : val.toFixed(1));
  const formatPct = (val: number) => val.toFixed(1) + '%';

  const metrics = [
    {
      id: 'mlu',
      title: '표현력 지수 (MLU)',
      desc: '한 번 말할 때 평균적으로 사용하는 단어의 개수',
      valueStr: formatMlu(mluScore) + ' 단어',
      subValueStr:
        typeof mluPeerAvgScore === 'number' && Number.isFinite(mluPeerAvgScore)
          ? `또래 평균 ${formatMlu(Number(mluPeerAvgScore))} 단어`
          : '또래 평균 준비 중',
      percent: Math.min(100, (mluScore / 10) * 100),
      barColor: 'bg-button-yellow',
    },
    {
      id: 'completeness',
      title: '문장 완성도',
      desc: '대화 중 문법적으로 완전한 형태의 문장을 구사한 비율',
      valueStr: formatPct(sentenceCompletenessPct),
      subValueStr: '완전한 문장으로 말한 비율',
      percent: Math.min(100, sentenceCompletenessPct),
      barColor: 'bg-button-blue',
    },
    {
      id: 'context',
      title: '맥락 이해도',
      desc: '질문의 흐름과 상황을 이해하고 반응한 정도',
      valueStr: formatPct(contextUnderstandingScore),
      subValueStr: '맥락을 파악한 발화 비율',
      percent: Math.min(100, contextUnderstandingScore),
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
                <Text className="text-[15px] font-extrabold text-black">
                  {m.title}
                </Text>
              </View>
              <Text className="font-regular text-sm leading-5 text-black/50">
                {m.desc}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-lg font-extrabold text-black">
                {m.valueStr}
              </Text>
              <Text className="mt-0.5 text-xs font-bold text-black/40">
                {m.subValueStr}
              </Text>
            </View>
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

function getSummaryText(value: unknown) {
  if (typeof value === 'string') {
    return value;
  }

  if (isSummaryObject(value)) {
    return (
      value.observation ??
      value.guides?.map(getGuideDescription).join('\n') ??
      ''
    );
  }

  return '';
}

function isSummaryObject(
  value: unknown,
): value is { observation?: string; guides?: unknown[] } {
  return Boolean(value && typeof value === 'object');
}

function normalizeGuideContent(
  content: ParentingGuide['content'] | null | undefined,
) {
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
    observation:
      typeof content.observation === 'string' ? content.observation : '',
    guides: Array.isArray(content.guides)
      ? content.guides.map(normalizeGuideStep)
      : [],
  };
}

function normalizeGuideStep(
  step: ParentingGuideStep | Record<string, unknown>,
): ParentingGuideStep {
  return {
    step: Number.isFinite(Number(step.step)) ? Number(step.step) : 0,
    title: typeof step.title === 'string' ? step.title : '',
    action: typeof step.action === 'string' ? step.action : '',
    details: Array.isArray(step.details)
      ? step.details.filter(
          (detail): detail is string => typeof detail === 'string',
        )
      : [],
  };
}

function getGuideDescription(guide: unknown) {
  if (typeof guide === 'string') {
    return guide;
  }

  if (guide && typeof guide === 'object') {
    const guideRecord = guide as Record<string, unknown>;

    if (typeof guideRecord.action === 'string') {
      return guideRecord.action;
    }

    if (Array.isArray(guideRecord.details)) {
      return guideRecord.details
        .filter((detail): detail is string => typeof detail === 'string')
        .join('\n');
    }
  }

  return '';
}

function getSummaryLines(value: unknown) {
  return getSummaryText(value)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitDetail(detail: string) {
  const separatorIndex = detail.indexOf(':');

  if (separatorIndex < 0) {
    return {
      label: '',
      body: detail,
    };
  }

  return {
    label: detail.slice(0, separatorIndex).trim(),
    body: detail.slice(separatorIndex + 1).trim(),
  };
}

export default WeeklyReportSection;
