import { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import type {
  EmotionScore,
  ReportKeyword,
  WeeklyReportDetail,
} from '../../../types/report';

const EMOTION_COLORS = ['#FFD21E', '#66D4FF', '#FF859F', '#A9E241'];
const EMOTION_COLOR_CLASSES = [
  'bg-profile-yellow',
  'bg-profile-blue',
  'bg-button-pink',
  'bg-profile-green',
];
const WORD_CLOUD_COLORS = [
  '#74C0FC',
  '#F06595',
  '#94D82D',
  '#FF922B',
  '#5C7C8A',
  '#FFD43B',
  '#E07A5F',
];

function WeeklyReportSection({ report }: { report: WeeklyReportDetail }) {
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
            <Text className="mt-1 font-extrabold text-xl text-black">{report.totalChatSessions}회</Text>
          </View>
          <View className="w-1/2 items-center border-b border-black/5 pb-5 pt-2">
            <Text className="font-bold text-sm text-black/40">대화 시간</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">{formatDuration(report.totalChatDurationSeconds)}</Text>
          </View>
          <View className="w-1/2 items-center border-r border-black/5 pt-5 pb-2">
            <Text className="font-bold text-sm text-black/40">우리 아이 생후</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">{Math.floor(report.daysAfterBirth / 30.4375)}개월</Text>
          </View>
          <View className="w-1/2 items-center pt-5 pb-2">
            <Text className="font-bold text-sm text-black/40">당시 발달 단계</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">{report.developmentLevelSnapshot}단계</Text>
          </View>
        </View>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">
          자주 사용하는 단어
        </Text>
        <View className="mt-4 min-h-48">
          <CustomWordCloud
            words={report.keywords.topWords}
            maxFrequency={getMaxFrequency(report.keywords.topWords)}
          />
        </View>
        <Text className="mt-2 text-center font-bold text-sm text-black/50">
          이번 주 총 {report.keywords.totalWordSpoken}개의 말을 사용했어요
        </Text>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">감정 흐름</Text>
        <View className="mt-4 flex-row items-center">
          <EmotionDonut scores={report.emotionState.emotionScores} />
          <View className="ml-5 flex-1 gap-3">
            {report.emotionState.emotionScores.map((emotion, index) => (
              <View key={emotion.emotionName}>
                <View className="mb-1 flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <View
                      className={`mr-2 h-3 w-3 rounded-full ${EMOTION_COLOR_CLASSES[
                        index % EMOTION_COLOR_CLASSES.length
                      ]}`}
                    />
                    <Text className="font-bold text-sm text-black">
                      {emotion.emotionName}
                    </Text>
                  </View>
                  <Text className="font-bold text-sm text-black/50">
                    {Math.round(emotion.score * 100)}%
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
        <Text className="mt-4 font-regular text-base leading-6 text-black/70">
          {report.emotionState.emotionSummary}
        </Text>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">
          아이 발달 정도
        </Text>
        <DevelopmentBars report={report} />
        <Text className="mt-4 font-regular text-base leading-6 text-black/70">
          {report.developmentStatus.developmentSummary}
        </Text>
      </View>

      <View className="rounded-3xl bg-white px-5 py-5 shadow-sm">
        <Text className="font-extrabold text-lg text-black">육아 가이드</Text>
        <Text className="mt-3 font-bold text-base leading-6 text-black">
          {report.parentingRecommendation.parentingRecommendationSummary}
        </Text>
        <View className="mt-4 gap-3">
          {report.parentingRecommendation.parentingGuides.map((guide) => (
            <View
              key={`${guide.category}-${guide.content}`}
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

type PlacedWord = {
  keyword: string;
  fontSize: number;
  color: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

function generateWordCloud(words: ReportKeyword[], maxFreq: number): PlacedWord[] {
  const placed: PlacedWord[] = [];
  const sortedWords = [...words].sort((a, b) => b.frequency - a.frequency);

  for (let i = 0; i < sortedWords.length; i++) {
    const word = sortedWords[i];
    const ratio = maxFreq > 0 ? word.frequency / maxFreq : 1;
    const fontSize = 18 + ratio * 32; 
    const color = WORD_CLOUD_COLORS[i % WORD_CLOUD_COLORS.length];
    
    // Approximate bounding box
    const width = word.keyword.length * fontSize * 1.0; 
    const height = fontSize * 1.3;
    
    let x = 0;
    let y = 0;
    let angle = 0;
    let radius = 0;
    let isIntersecting = true;
    
    // Spiral placement
    while (isIntersecting) {
      x = radius * Math.cos(angle);
      y = radius * Math.sin(angle);
      
      const padX = 6;
      const padY = 4;
      const left = x - width / 2 - padX;
      const right = x + width / 2 + padX;
      const top = y - height / 2 - padY;
      const bottom = y + height / 2 + padY;
      
      isIntersecting = placed.some((p) => {
        const pLeft = p.x - p.width / 2;
        const pRight = p.x + p.width / 2;
        const pTop = p.y - p.height / 2;
        const pBottom = p.y + p.height / 2;
        return !(right < pLeft || left > pRight || bottom < pTop || top > pBottom);
      });
      
      if (isIntersecting) {
        angle += 0.5;
        radius += 1.5;
      }
    }
    
    placed.push({ keyword: word.keyword, fontSize, color, x, y, width, height });
  }
  
  return placed;
}

function CustomWordCloud({
  words,
  maxFrequency,
}: {
  words: ReportKeyword[];
  maxFrequency: number;
}) {
  const placedWords = useMemo(
    () => generateWordCloud(words, maxFrequency),
    [words, maxFrequency]
  );

  return (
    <View className="h-48 w-full items-center justify-center overflow-hidden">
      {placedWords.map((pw, i) => (
        <Text
          key={pw.keyword + i}
          className="absolute text-center font-extrabold"
          style={{
            fontSize: Math.round(pw.fontSize),
            color: pw.color,
            width: pw.width,
            height: pw.height,
            lineHeight: Math.round(pw.height),
            left: '50%',
            top: '50%',
            transform: [
              { translateX: pw.x - pw.width / 2 },
              { translateY: pw.y - pw.height / 2 },
            ],
          }}
        >
          {pw.keyword}
        </Text>
      ))}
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
      <SvgText
        x="56"
        y="53"
        fill="#111111"
        fontSize="14"
        fontWeight="700"
        textAnchor="middle"
      >
        감정
      </SvgText>
      <SvgText
        x="56"
        y="70"
        fill="#777777"
        fontSize="11"
        fontWeight="700"
        textAnchor="middle"
      >
        분포
      </SvgText>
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

function getMaxFrequency(words: ReportKeyword[]) {
  return Math.max(...words.map((word) => word.frequency), 1);
}

function formatPeriod(start: string, end: string) {
  return `${start.replace(/-/g, '.')} - ${end.replace(/-/g, '.')}`;
}

function formatBarValue(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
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

export default WeeklyReportSection;
