package com.samulnori.bbaekkom.domain.report.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import com.samulnori.bbaekkom.domain.report.dto.ReportGuideContentDto;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class WeeklyReportDetailResponse {
    private final Long profileId;
    private final String name;
    private final LocalDate birthDate;
    private final String gender;

    private final Long reportId;
    private final LocalDate periodStartDate;
    private final LocalDate periodEndDate;
    private final Integer totalChatSessions;
    private final Integer totalChatDurationSeconds;
    private final Integer daysAfterBirth;
    private final Integer developmentLevelSnapshot;
    private final LocalDateTime createdAt;

    private final KeywordDto keywords;
    private final ParentingRecommendationDto parentingRecommendation;
    private final EmotionStateDto emotionState;
    private final DevelopmentStatusDto developmentStatus;

    @Getter
    @Builder
    public static class KeywordDto {
        private final int totalWordSpoken;
        private final List<TopWordDto> topWords;
    }

    @Getter
    @Builder
    public static class TopWordDto {
        private final Long reportKeywordId;
        private final String keyword;
        private final int frequency;
    }

    @Getter
    @Builder
    public static class ParentingRecommendationDto {
        private final List<ParentingGuideDto> parentingGuides;
        private final String parentingRecommendationSummary;
    }

    @Getter
    @Builder
    public static class ParentingGuideDto {
        private final String category;
        private final ReportGuideContentDto content;
    }

    @Getter
    @Builder
    public static class EmotionStateDto {
        private final List<EmotionScoreDto> emotionScores;
        private final String emotionSummary;
    }

    @Getter
    @Builder
    public static class EmotionScoreDto {
        private final String emotionName;
        private final BigDecimal score;
    }

    @Getter
    @Builder
    public static class DevelopmentStatusDto {
        private final BigDecimal mluScore;
        private final BigDecimal sentenceCompletenessPct;
        private final BigDecimal contextUnderstandingScore;
        private final String developmentSummary;
    }
}
