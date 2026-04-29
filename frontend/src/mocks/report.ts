import type {
  ChatReportDetail,
  DailyReports,
  ReportCalendar,
  WeeklyReportDetail,
} from '../types/report';

export const MOCK_REPORT_CALENDAR: ReportCalendar = {
  year: 2026,
  month: 4,
  days: Array.from({ length: 30 }, (_, index) => {
    const day = index + 1;
    const date = `2026-04-${String(day).padStart(2, '0')}`;
    const dailyMap: Record<number, number[]> = {
      16: [1],
      17: [3],
      22: [4],
      23: [2],
    };
    const weeklyMap: Record<number, number> = {
      14: 1,
      21: 2,
      28: 3,
    };

    return {
      date,
      dailyReportCount: dailyMap[day]?.length ?? 0,
      dailyChatSessionIds: dailyMap[day] ?? [],
      weeklyReportId: weeklyMap[day] ?? null,
    };
  }),
};

export const MOCK_DAILY_REPORTS: DailyReports = {
  date: '2026-04-23',
  dailyReports: [
    {
      chatSessionId: 2,
      characterId: 1,
      characterName: '토리',
      characterImageUrl: '',
      startedAt: '2026-04-23T17:51:34',
      endedAt: '2026-04-23T17:59:34',
      conversationSummary:
        '토끼 인형을 던지지 않고 안아주는 방법을 이야기하며 물건을 소중히 다루는 규칙을 확인했어요.',
    },
  ],
  weeklyReport: {
    reportId: 3,
    periodStartDate: '2026-04-22',
    periodEndDate: '2026-04-28',
    totalChatSessions: 4,
    totalChatDurationSeconds: 2520,
    createdAt: '2026-04-28T14:17:15',
    reportYear: 2026,
    reportWeek: 17,
  },
};

export const MOCK_WEEKLY_REPORT: WeeklyReportDetail = {
  profileId: 1,
  name: '하윤',
  birthDate: '2021-01-24',
  gender: 'FEMALE',
  reportId: 3,
  periodStartDate: '2026-04-22',
  periodEndDate: '2026-04-28',
  totalChatSessions: 4,
  totalChatDurationSeconds: 2520,
  daysAfterBirth: 1839,
  developmentLevelSnapshot: 4,
  createdAt: '2026-04-28T14:17:15',
  keywords: {
    totalWordSpoken: 520,
    topWords: [
      { reportKeywordId: 7, keyword: '엄마', frequency: 10 },
      { reportKeywordId: 8, keyword: '놀이', frequency: 8 },
      { reportKeywordId: 9, keyword: '아빠', frequency: 7 },
      { reportKeywordId: 10, keyword: '맘마', frequency: 6 },
      { reportKeywordId: 11, keyword: '빠빠', frequency: 5 },
      { reportKeywordId: 12, keyword: '신나', frequency: 4 },
      { reportKeywordId: 13, keyword: '안녕', frequency: 3 },
      { reportKeywordId: 14, keyword: '좋아', frequency: 3 },
      { reportKeywordId: 15, keyword: '싫어', frequency: 2 },
      { reportKeywordId: 16, keyword: '구름', frequency: 2 },
    ],
  },
  parentingRecommendation: {
    parentingGuides: [
      {
        category: 'COMMUNICATION',
        content: {
          observation:
            '하윤은 자연에 대한 호기심과 상상놀이 표현이 풍부하고, 감각 조절 활동을 잘 받아들였어요.',
          guides: [
            {
              step: 1,
              title: '미니 과학 활동',
              timing: '10~15분',
              description:
                '투명 유리병과 얼음으로 작은 구름 만들기를 보여주며 왜 그런지 짧게 이야기해 주세요.',
            },
            {
              step: 2,
              title: '감각·호흡 놀이',
              timing: '5분',
              description:
                '토리나 쿠션을 배에 올리고 숨을 깊게 들이마셨다가 구름처럼 천천히 불어 보게 해 주세요.',
            },
          ],
        },
      },
      {
        category: 'EDUCATION',
        content: {
          observation:
            '하윤은 순서를 세거나 역할을 나누는 놀이에서 규칙을 이해하려는 모습을 보였어요.',
          guides: [
            {
              step: 1,
              title: '역할놀이로 책임감 기르기',
              timing: '10분',
              description:
                '인형에게 이불을 덮어주고 순서를 세어 보며 미세운동과 규칙 이해를 함께 연습해 주세요.',
            },
            {
              step: 2,
              title: '수·순서 연습',
              timing: '수시',
              description:
                '기다릴 때 숫자를 세고 먼저-다음 표현을 반복하며 성공하면 바로 칭찬해 주세요.',
            },
          ],
        },
      },
    ],
    parentingRecommendationSummary:
      '감정 표현 뒤에는 아이가 고를 수 있는 행동을 두 가지 정도 제시해 주세요.',
  },
  emotionState: {
    emotionScores: [
      { emotionName: '행복함', score: 0.6 },
      { emotionName: '슬픔', score: 0.3 },
      { emotionName: '평온함', score: 0.1 },
    ],
    emotionSummary: '속상함을 잘 표현하고 스스로 진정하는 모습을 보였습니다.',
  },
  developmentStatus: {
    mluScore: 5.1,
    sentenceCompletenessPct: 82.5,
    contextUnderstandingScore: 4,
    developmentSummary:
      '속상함을 말로 표현하고 토끼 인형을 안아주는 대체 행동을 수용했습니다. 구름, 비, 여행처럼 상상 단어도 풍부해졌습니다.',
  },
};

export const MOCK_CHAT_REPORT: ChatReportDetail = {
  profileId: 1,
  chatSessionId: '2',
  character: {
    characterId: 1,
    characterName: '컵짱이',
    characterImageUrl: '',
  },
  chatSession: {
    actualDurationSeconds: 1860,
    startedAt: '2026-04-27T14:00:00',
    endedAt: '2026-04-27T14:31:00',
  },
  summary: {
    conversationSummary:
      '아이가 컵짱이와 오늘 있었던 일을 이야기하며 즐겁게 대화했습니다.',
  },
};
