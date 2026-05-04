export type ReportCalendarDay = {
  date: string;
  dailyReportCount: number;
  dailyChatSessionIds: string[];
  weeklyReportId: number | null;
};

export type ReportCalendar = {
  year: number;
  month: number;
  days: ReportCalendarDay[];
};

export type DailyReportItem = {
  chatSessionId: string;
  characterId: number;
  characterName: string;
  characterImageUrl: string;
  startedAt: string;
  endedAt: string;
  conversationSummary: string;
};

export type DailyWeeklyReportSummary = {
  reportId: number;
  periodStartDate: string;
  periodEndDate: string;
  totalChatSessions: number | string;
  totalChatDurationSeconds: number | string;
  createdAt: string;
  reportYear?: number;
  reportWeek?: number;
};

export type DailyReports = {
  date: string;
  dailyReports: DailyReportItem[];
  weeklyReport: DailyWeeklyReportSummary | null;
};

export type ReportKeyword = {
  reportKeywordId: number;
  keyword: string;
  frequency: number;
};

export type ParentingGuideStep = {
  step: number;
  title: string;
  timing: string;
  description: string;
};

export type ParentingGuideContent = {
  observation: string;
  guides: ParentingGuideStep[];
};

export type ParentingGuide = {
  category: 'COMMUNICATION' | 'EDUCATION' | string;
  content: string | ParentingGuideContent;
};

export type EmotionScore = {
  emotionName: string;
  score: number;
};

export type WeeklyReportDetail = {
  profileId: number;
  name: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | null;
  reportId: number;
  periodStartDate: string;
  periodEndDate: string;
  totalChatSessions: number;
  totalChatDurationSeconds: number;
  daysAfterBirth: number;
  developmentLevelSnapshot: number;
  createdAt: string;
  keywords: {
    totalWordSpoken: number;
    topWords: ReportKeyword[];
  };
  parentingRecommendation: {
    parentingGuides: ParentingGuide[];
    parentingRecommendationSummary: string;
  };
  emotionState: {
    emotionScores: EmotionScore[];
    emotionSummary: string;
  };
  developmentStatus: {
    mluScore: number;
    sentenceCompletenessPct: number;
    contextUnderstandingScore: number;
    developmentSummary: string;
  };
};

export type ChatReportDetail = {
  profileId: number;
  chatSessionId: string;
  character: {
    characterId: number;
    characterName: string;
    characterImageUrl: string;
  };
  chatSession: {
    actualDurationSeconds: number;
    startedAt: string;
    endedAt: string;
  };
  summary: {
    conversationSummary: string;
  };
};

export type ChatMessage = {
  messageId: number;
  senderType: 'USER' | 'SYSTEM';
  content: string;
  isInterrupted: boolean | null;
  createdAt: string;
};

export type ChatMessagesResponse = {
  chatSessionId: string;
  messages: ChatMessage[];
  hasNext: boolean;
  nextCursor: number | null;
};
