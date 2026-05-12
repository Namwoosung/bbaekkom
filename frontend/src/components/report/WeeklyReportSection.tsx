import { useMemo, useRef, useState } from 'react';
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
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ImageSourcePropType,
  StyleProp,
  ViewStyle,
} from 'react-native';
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

const REPORT_PAGE_HEIGHT_RATIO = 1.96;
const REPORT_HORIZONTAL_MARGIN = 48;
const REPORT_PAGINATION_SPACE = 36;

const TEACHER_MASCOT_CARD_IMAGE = require('../../assets/images/mascot/mascot-teacher-card.webp');
const REPORT_COVER_BACKGROUND_IMAGE = require('../../assets/images/report/background.webp');
const REPORT_COVER_HIGHLIGHT_IMAGE = require('../../assets/images/report/highlights.webp');
const REPORT_CHAT_COUNT_CARD_IMAGE = require('../../assets/images/report/chat-count-card.webp');
const REPORT_CHAT_TIME_CARD_IMAGE = require('../../assets/images/report/chat-time-card.webp');
const MASCOT_TEACHER_REPORT_IMAGE = require('../../assets/images/mascot/mascot-teacher-report.webp');
const REPORT_MESSAGE_IMAGE = require('../../assets/images/report/message.webp');
const REPORT_MESSAGE2_IMAGE = require('../../assets/images/report/message2.webp');
const REPORT_SITUATION_IMAGE = require('../../assets/images/report/situation.webp');
const REPORT_EXPRESSION_OF_EMOTION_IMAGE = require('../../assets/images/report/expression-of-emotion.webp');
const REPORT_FEELING_OF_NEED_IMAGE = require('../../assets/images/report/feeling-of-need.webp');

const REPORT_COVER_TITLE_FONT = Platform.select({
  ios: 'Cafe24 Ssurround OTF Bold',
  android: 'Cafe24Ssurround',
  default: 'Cafe24Ssurround',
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

const COVER_STAT_VALUE_TEXT_STYLE = {
  fontFamily: REPORT_COVER_TITLE_FONT,
  lineHeight: 33,
} as const;

const REPORT_YELLOW_SHADOW_STYLE = {
  elevation: 8,
  shadowColor: '#FEDA33',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.42,
  shadowRadius: 14,
} as const;

const WORD_CARD_MASCOT_IMAGE_STYLE = {
  bottom: -160,
  height: 385,
  right: -30,
  width: 350,
} as const;

const COVER_STAT_VALUE_POSITION_BY_VARIANT = {
  chat: {
    left: 16,
    top: 47,
  },
  time: {
    left: 16,
    top: 47,
  },
} as const;

const COVER_STAT_IMAGE_BY_VARIANT = {
  chat: REPORT_CHAT_COUNT_CARD_IMAGE,
  time: REPORT_CHAT_TIME_CARD_IMAGE,
} as const;

const EMOTION_COLORS = ['#FFD21E', '#66D4FF', '#FF859F', '#A9E241'];
const EMOTION_COLOR_CLASSES = [
  'bg-profile-yellow',
  'bg-profile-blue',
  'bg-button-pink',
  'bg-profile-green',
];
const EMOTION_SUMMARY_IMAGE_BY_INDEX = [
  REPORT_SITUATION_IMAGE,
  REPORT_EXPRESSION_OF_EMOTION_IMAGE,
  REPORT_FEELING_OF_NEED_IMAGE,
] as const;

function SummaryLines({
  lines,
  textClassName = 'font-nanum text-base leading-6 text-black/70',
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
          <Text className="mr-2 font-nanumExtraBold text-sm leading-6 text-black/30">
            {index + 1}
          </Text>
          <Text className={`flex-1 ${textClassName}`}>{line}</Text>
        </View>
      ))}
    </View>
  );
}

function WeeklyReportSection({
  availableHeight = 0,
  report,
}: WeeklyReportSectionProps) {
  const { width } = useWindowDimensions();
  const [currentPage, setCurrentPage] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);
  const pagerWidth = Math.max(width, 1);
  const maxReportHeight =
    availableHeight > REPORT_PAGINATION_SPACE
      ? availableHeight - REPORT_PAGINATION_SPACE
      : Number.POSITIVE_INFINITY;
  const maxReportWidthByHeight = Math.floor(
    maxReportHeight / REPORT_PAGE_HEIGHT_RATIO,
  );
  const reportCardWidth = Math.max(
    Math.min(width - REPORT_HORIZONTAL_MARGIN, maxReportWidthByHeight),
    1,
  );
  const pageHeight = Math.round(reportCardWidth * REPORT_PAGE_HEIGHT_RATIO);
  const sectionHeight =
    availableHeight > 0
      ? availableHeight
      : pageHeight + REPORT_PAGINATION_SPACE;
  const carouselOffsetTop = Math.max(
    Math.round((sectionHeight - pageHeight) / 2),
    0,
  );
  const paginationOffsetTop = carouselOffsetTop + pageHeight + 12;
  const pageSizeStyle = useMemo<StyleProp<ViewStyle>>(
    () => ({ height: pageHeight }),
    [pageHeight],
  );
  const sectionSizeStyle = useMemo<StyleProp<ViewStyle>>(
    () => ({ height: sectionHeight }),
    [sectionHeight],
  );
  const carouselPositionStyle = useMemo<StyleProp<ViewStyle>>(
    () => ({ height: pageHeight, top: carouselOffsetTop }),
    [carouselOffsetTop, pageHeight],
  );
  const paginationPositionStyle = useMemo<StyleProp<ViewStyle>>(
    () => ({ top: paginationOffsetTop }),
    [paginationOffsetTop],
  );
  const navButtonPositionStyle = useMemo<StyleProp<ViewStyle>>(
    () => ({
      left: (pagerWidth - reportCardWidth) / 2 + 16,
      right: (pagerWidth - reportCardWidth) / 2 + 16,
      top: carouselOffsetTop + pageHeight - 72,
    }),
    [carouselOffsetTop, pageHeight, pagerWidth, reportCardWidth],
  );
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
    { key: 'words-emotion', title: '마음 들여다보기' },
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
    const nextPage = Math.round(event.nativeEvent.contentOffset.x / pagerWidth);

    setCurrentPage((prevPage) => (prevPage === nextPage ? prevPage : nextPage));
  };
  const scrollToPage = (page: number) => {
    const targetPage = Math.max(0, Math.min(page, pages.length - 1));

    scrollViewRef.current?.scrollTo({
      animated: true,
      x: targetPage * pagerWidth,
      y: 0,
    });
  };
  const handlePreviousPagePress = () => {
    scrollToPage(currentPage - 1);
  };
  const handleNextPagePress = () => {
    scrollToPage(currentPage + 1);
  };

  return (
    <View className="w-full overflow-hidden" style={sectionSizeStyle}>
      <View className="absolute left-0 right-0" style={carouselPositionStyle}>
        <AnimatedScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          bounces={false}
          className="w-full"
          contentContainerStyle={pageSizeStyle}
          decelerationRate="fast"
          disableIntervalMomentum
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          snapToAlignment="start"
          snapToInterval={pagerWidth}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onMomentumScrollEnd={handleMomentumEnd}
        >
          <WeeklyReportPage
            index={0}
            pageHeight={pageHeight}
            pageSizeStyle={pageSizeStyle}
            pagerWidth={pagerWidth}
            reportCardWidth={reportCardWidth}
            currentPage={currentPage}
            scrollX={scrollX}
          >
            <WeeklyReportCover pageSizeStyle={pageSizeStyle} report={report} />
          </WeeklyReportPage>

          <WeeklyReportPage
            index={1}
            pageHeight={pageHeight}
            pageSizeStyle={pageSizeStyle}
            pagerWidth={pagerWidth}
            reportCardWidth={reportCardWidth}
            currentPage={currentPage}
            scrollX={scrollX}
          >
            <ReportPageShell
              pageSizeStyle={pageSizeStyle}
              title="마음 들여다보기"
              contentClassName="mt-1 flex-1"
            >
              <ScrollView
                className="-mx-1"
                contentContainerClassName="px-1 pb-4"
                showsVerticalScrollIndicator={false}
              >
                <View
                  className="overflow-visible rounded-3xl bg-white px-4 pb-7 pt-4"
                  style={REPORT_YELLOW_SHADOW_STYLE}
                >
                  <ReportContentSectionTitle
                    iconSource={REPORT_MESSAGE_IMAGE}
                    title="아이가 자주 사용한 단어"
                    subtitle={
                      <WeeklyWordCountBadge
                        count={report.keywords.totalWordSpoken}
                      />
                    }
                  />
                  <View className="relative mt-1 min-h-32 overflow-visible rounded-3xl">
                    <Image
                      source={MASCOT_TEACHER_REPORT_IMAGE}
                      className="absolute"
                      resizeMode="contain"
                      style={WORD_CARD_MASCOT_IMAGE_STYLE}
                    />
                    <View className="relative z-10">
                      <WordCloud
                        words={
                          Array.isArray(report.keywords.topWords)
                            ? report.keywords.topWords
                            : []
                        }
                      />
                    </View>
                  </View>
                </View>

                <View
                  className="mt-8 rounded-3xl bg-white px-4 py-5"
                  style={REPORT_YELLOW_SHADOW_STYLE}
                >
                  <ReportContentSectionTitle
                    iconSource={REPORT_MESSAGE2_IMAGE}
                    title="이번 주 아이의 감정 TOP 3"
                    subtitle="모든 발화를 분석한 감정 점수예요"
                  />
                  <View className="mt-4 flex-row items-center">
                    <EmotionDonut scores={emotionScores} />
                    <View className="ml-5 flex-1 gap-2">
                      {emotionScores.slice(0, 3).map((emotion, index) => (
                        <View key={emotion.emotionName}>
                          <View className="mb-0 flex-row items-center">
                            <View className="flex-row items-center">
                              <View
                                className={`mr-2 h-3 w-3 rounded-full ${
                                  EMOTION_COLOR_CLASSES[
                                    index % EMOTION_COLOR_CLASSES.length
                                  ]
                                }`}
                              />
                              <Text className="font-nanumBold text-sm text-black">
                                {formatEmotionName(emotion.emotionName)}
                              </Text>
                            </View>
                          </View>
                          <View className="flex-row items-center">
                            <View className="flex-1">
                              <EmotionBar
                                color={
                                  EMOTION_COLORS[index % EMOTION_COLORS.length]
                                }
                                score={emotion.score}
                              />
                            </View>
                            <Text className="ml-3 min-w-10 -translate-x-2 text-right font-nanumBold text-sm text-black/50">
                              {formatEmotionPercent(emotion.score)}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>

                <EmotionSummaryStrip
                  lines={getSummaryLines(report.emotionState.emotionSummary)}
                />
              </ScrollView>
            </ReportPageShell>
          </WeeklyReportPage>
          <WeeklyReportPage
            index={2}
            pageHeight={pageHeight}
            pageSizeStyle={pageSizeStyle}
            pagerWidth={pagerWidth}
            reportCardWidth={reportCardWidth}
            currentPage={currentPage}
            scrollX={scrollX}
          >
            <ReportPageShell pageSizeStyle={pageSizeStyle} title="발달 기록">
              <Text className="mt-1 font-nanumBold text-sm text-black/50">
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
              index={pageIndex + 3}
              pageHeight={pageHeight}
              pageSizeStyle={pageSizeStyle}
              pagerWidth={pagerWidth}
              reportCardWidth={reportCardWidth}
              currentPage={currentPage}
              scrollX={scrollX}
            >
              <ReportPageShell pageSizeStyle={pageSizeStyle} title={page.title}>
                <Text className="mt-1 font-nanumBold text-sm text-black/50">
                  {page.subtitle}
                </Text>
                {pageIndex === 0 && parentingSummary ? (
                  <View className="mt-5 rounded-2xl bg-background-base px-4 py-4">
                    <View className="mb-2 flex-row items-center gap-1.5">
                      <View className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <Text className="font-nanumExtraBold text-xs text-black/40">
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
      </View>

      <View
        className="absolute left-0 right-0 flex-row items-center justify-center gap-2"
        style={paginationPositionStyle}
      >
        {pages.map((page, index) => (
          <View
            key={page.key}
            className={`h-2 rounded-full ${
              currentPage === index ? 'w-6 bg-primary' : 'w-2 bg-black/15'
            }`}
          />
        ))}
      </View>

      <View
        className="absolute flex-row items-center justify-between"
        style={navButtonPositionStyle}
      >
        {currentPage > 0 ? (
          <ReportPageNavButton
            direction="previous"
            onPress={handlePreviousPagePress}
          />
        ) : (
          <View className="h-14 w-14" />
        )}
        {currentPage < pages.length - 1 ? (
          <ReportPageNavButton direction="next" onPress={handleNextPagePress} />
        ) : (
          <View className="h-14 w-14" />
        )}
      </View>
    </View>
  );
}

function WeeklyReportCover({
  pageSizeStyle,
  report,
}: {
  pageSizeStyle: StyleProp<ViewStyle>;
  report: WeeklyReportDetail;
}) {
  return (
    <ImageBackground
      source={REPORT_COVER_BACKGROUND_IMAGE}
      className="overflow-hidden rounded-2xl px-6 pb-7 pt-7 shadow-sm"
      imageClassName="rounded-2xl"
      resizeMode="stretch"
      style={pageSizeStyle}
    >
      <View className="items-center">
        <Image
          source={TEACHER_MASCOT_CARD_IMAGE}
          resizeMode="contain"
          style={COVER_MASCOT_CARD_STYLE}
        />
      </View>

      <View className="mt-6">
        <Text className="font-nanumExtraBold text-xl text-black/60">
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
        <CoverStatItem value={`${report.totalChatSessions}회`} variant="chat" />
        <CoverStatItem
          value={formatReportDurationSeconds(report.totalChatDurationSeconds)}
          variant="time"
        />
      </View>
    </ImageBackground>
  );
}

function CoverStatItem({
  value,
  variant,
}: {
  value: string;
  variant: 'chat' | 'time';
}) {
  return (
    <View className="relative h-28 flex-1 overflow-visible">
      <Image
        source={COVER_STAT_IMAGE_BY_VARIANT[variant]}
        className="absolute h-full w-full"
        resizeMode="stretch"
      />
      <Text
        className="absolute text-2xl text-black"
        style={[
          COVER_STAT_VALUE_TEXT_STYLE,
          COVER_STAT_VALUE_POSITION_BY_VARIANT[variant],
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

function ReportPageNavButton({
  direction,
  onPress,
}: {
  direction: 'previous' | 'next';
  onPress: () => void;
}) {
  const isPrevious = direction === 'previous';

  return (
    <Pressable
      accessibilityLabel="다음 리포트 페이지"
      accessibilityRole="button"
      className="h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm"
      hitSlop={8}
      onPress={onPress}
    >
      <Svg width={30} height={18} viewBox="0 0 30 18">
        <Path
          d={
            isPrevious
              ? 'M28 9 H5 M12 2 L5 9 L12 16'
              : 'M2 9 H25 M18 2 L25 9 L18 16'
          }
          stroke="#7EA7D7"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </Pressable>
  );
}

function WeeklyReportPage({
  children,
  currentPage,
  index,
  pageHeight,
  pageSizeStyle,
  pagerWidth,
  reportCardWidth,
  scrollX,
}: {
  children: ReactNode;
  currentPage: number;
  index: number;
  pageHeight: number;
  pageSizeStyle: StyleProp<ViewStyle>;
  pagerWidth: number;
  reportCardWidth: number;
  scrollX: SharedValue<number>;
}) {
  const shouldRenderContent = Math.abs(currentPage - index) <= 1;
  const animatedStyle = useAnimatedStyle(() => {
    const progress = scrollX.value / pagerWidth - index;

    return {
      height: pageHeight,
      width: pagerWidth,
      opacity: interpolate(
        progress,
        [-1, 0, 1],
        [0, 1, 0],
        Extrapolation.CLAMP,
      ),
    };
  });
  const reportCardStyle = useMemo<StyleProp<ViewStyle>>(
    () => [{ width: reportCardWidth }, pageSizeStyle],
    [pageSizeStyle, reportCardWidth],
  );

  return (
    <Animated.View
      className="items-center overflow-hidden"
      style={[pageSizeStyle, animatedStyle]}
    >
      <View style={reportCardStyle}>
        {shouldRenderContent ? children : null}
      </View>
    </Animated.View>
  );
}

function ReportPageShell({
  children,
  contentClassName = 'mt-5 flex-1',
  pageSizeStyle,
  title,
}: {
  children: ReactNode;
  contentClassName?: string;
  pageSizeStyle: StyleProp<ViewStyle>;
  title: string;
}) {
  return (
    <View
      className="overflow-hidden rounded-3xl bg-white px-5 pb-20 pt-5 shadow-sm"
      style={pageSizeStyle}
    >
      <ReportPageTitle title={title} />

      <View className={contentClassName}>{children}</View>
    </View>
  );
}

function ReportPageTitle({ title }: { title: string }) {
  return (
    <View className="mb-3 items-center">
      <View className="items-center">
        <View className="flex-row items-center justify-center gap-2">
          <Text className="text-xl">🌱</Text>
          <Text className="font-nanumExtraBold text-2xl text-black">
            {title}
          </Text>
          <Text className="text-xl">🌱</Text>
        </View>
        <View className="mt-3 h-1 w-40 rounded-full bg-primary/20">
          <View className="h-1 w-24 self-center rounded-full bg-primary" />
        </View>
      </View>
    </View>
  );
}

function ReportContentSectionTitle({
  iconSource,
  subtitle,
  title,
}: {
  iconSource: ImageSourcePropType;
  subtitle?: ReactNode;
  title: string;
}) {
  return (
    <View className="flex-row items-center">
      <Image
        source={iconSource}
        className="mr-3 h-14 w-14"
        resizeMode="contain"
      />
      <View className="flex-1">
        <Text className="text-left font-nanumExtraBold text-lg text-black">
          {title}
        </Text>
        {typeof subtitle === 'string' ? (
          <Text className="mt-1 font-nanumBold text-sm text-black/50">
            {subtitle}
          </Text>
        ) : (
          subtitle
        )}
      </View>
    </View>
  );
}

function WeeklyWordCountBadge({ count }: { count: number }) {
  return (
    <Text className="mt-1 font-nanumBold text-sm text-black/50">
      이번 주 총{' '}
      <Text className="font-nanumExtraBold text-base text-info">{count}개</Text>
      의 단어를 사용했어요
    </Text>
  );
}
function EmotionSummaryStrip({ lines }: { lines: string[] }) {
  const summaryLines = lines.slice(0, 3);

  if (summaryLines.length === 0) {
    return null;
  }

  return (
    <View className="mt-5 rounded-3xl bg-background-yellow px-2 py-3 shadow-sm">
      <View className="flex-row items-stretch">
        {summaryLines.map((line, index) => (
          <View
            key={`${line}-${index}`}
            className="flex-1 flex-row items-stretch"
          >
            <View className="flex-1 px-1">
              <View className="relative min-h-28 items-center justify-end px-1 pb-1 pt-16">
                <Image
                  source={EMOTION_SUMMARY_IMAGE_BY_INDEX[index]}
                  className="absolute top-0 h-16 w-16"
                  resizeMode="contain"
                />
                <Text className="text-center font-nanumBold text-sm leading-6 text-black/80">
                  {line.replace(/^\d+\s*/, '')}
                </Text>
              </View>
            </View>
            {index < summaryLines.length - 1 ? (
              <View className="h-full w-px bg-black/10" />
            ) : null}
          </View>
        ))}
      </View>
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
        <Text className="font-nanumExtraBold text-[17px] text-black">
          {getGuideLabel(guide.category)} 솔루션
        </Text>
      </View>

      {content.observation ? (
        <View className="mb-5 rounded-2xl bg-white px-4 py-3.5 shadow-sm">
          <View className="mb-2 flex-row items-center">
            <View className="mr-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
            <Text className="font-nanumExtraBold text-xs text-black/40">
              관찰된 모습
            </Text>
          </View>
          <SummaryLines
            lines={getSummaryLines(content.observation)}
            textClassName="font-nanumBold text-sm leading-6 text-black/80"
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
                    <Text className="font-nanumExtraBold text-xs text-black">
                      {step.step}
                    </Text>
                  </View>
                  <View className="flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                    <Text className="font-nanumExtraBold text-[15px] text-black">
                      {step.title}
                    </Text>
                    {step.action ? (
                      <View className="rounded-md bg-black/5 px-1.5 py-0.5">
                        <Text className="font-nanumExtraBold text-[10px] text-black/50">
                          {step.action}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View className="ml-2">
                    <Text className="font-nanumBold text-[10px] text-black/30">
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
                              <Text className="font-nanumExtraBold text-sm text-black/70">
                                {label}
                              </Text>
                            ) : null}
                            <Text className="font-nanum text-sm leading-6 text-black/70">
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
                <Text className="font-nanumExtraBold text-[15px] text-black">
                  {m.title}
                </Text>
              </View>
              <Text className="font-nanum text-sm leading-5 text-black/50">
                {m.desc}
              </Text>
            </View>
            <View className="items-end">
              <Text className="font-nanumExtraBold text-lg text-black">
                {m.valueStr}
              </Text>
              <Text className="mt-0.5 font-nanumBold text-xs text-black/40">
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
