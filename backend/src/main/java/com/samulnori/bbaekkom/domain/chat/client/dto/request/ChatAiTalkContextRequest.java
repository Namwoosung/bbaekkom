package com.samulnori.bbaekkom.domain.chat.client.dto.request;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.samulnori.bbaekkom.common.enums.Category;
import com.samulnori.bbaekkom.common.enums.Gender;
import com.samulnori.bbaekkom.common.enums.SenderType;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.entity.HiddenPrompt;
import com.samulnori.bbaekkom.domain.character.entity.Personality;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import com.samulnori.bbaekkom.domain.report.entity.Report;
import com.samulnori.bbaekkom.domain.report.entity.ReportGuide;
import com.samulnori.bbaekkom.domain.report.entity.ReportKeyword;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class ChatAiTalkContextRequest {

    private final Session session;
    private final ProfileContext profile;
    private final CharacterContext character;
    private final List<HiddenPromptContext> hiddenPrompts;
    private final List<MessageContext> currentSessionMessages;
    private final List<PastSessionContext> pastSessions;
    private final List<PastMessageContext> pastMessages;
    private final List<ParentReportContext> parentReports;

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class Session {
        private final Long chatSessionId;
        private final Integer actualDurationSeconds;
        private final Integer requestedTimerMinutes;
        private final LocalDateTime startedAt;
        private final LocalDateTime endedAt;
        private final Boolean isActive;

        public static Session from(ChatSession chatSession, LocalDateTime now) {
            return Session.builder()
                    .chatSessionId(chatSession.getId())
                    .actualDurationSeconds(resolveActualDurationSeconds(chatSession, now))
                    .requestedTimerMinutes(chatSession.getRequestedTimerMinutes())
                    .startedAt(chatSession.getStartedAt())
                    .endedAt(chatSession.getEndedAt())
                    .isActive(chatSession.getIsActive())
                    .build();
        }

        private static Integer resolveActualDurationSeconds(ChatSession chatSession, LocalDateTime now) {
            if (chatSession.getActualDurationSeconds() != null) {
                return chatSession.getActualDurationSeconds();
            }
            if (chatSession.getStartedAt() == null) {
                return 0;
            }
            LocalDateTime end = chatSession.getEndedAt() == null ? now : chatSession.getEndedAt();
            return (int) Math.max(0, Duration.between(chatSession.getStartedAt(), end).getSeconds());
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class ProfileContext {
        private final Long profileId;
        private final String name;
        private final LocalDate birthDate;
        private final Gender gender;
        private final Integer developmentLevel;

        public static ProfileContext from(Profile profile) {
            return ProfileContext.builder()
                    .profileId(profile.getId())
                    .name(profile.getName())
                    .birthDate(profile.getBirthDate())
                    .gender(profile.getGender())
                    .developmentLevel(profile.getDevelopmentLevel())
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class CharacterContext {
        private static final String DEFAULT_CHARACTER_NAME = "이름 없는 친구";
        private static final String DEFAULT_OBJECT_NAME = "사물";
        private static final String DEFAULT_SPEAKING_STYLE = "짧고 다정한 말투";
        private static final String DEFAULT_VOICE_TYPE = "bright_playful_tone";

        private final Long characterId;
        private final String characterName;
        private final String objectName;
        private final PersonalityContext personality;
        private final String speakingStyle;
        private final String voiceType;
        private final LocalDateTime lastChatAt;
        private final Integer lastTimerMinutes;

        public static CharacterContext from(Character character) {
            return CharacterContext.builder()
                    .characterId(character.getId())
                    .characterName(resolveText(character.getCharacterName(), DEFAULT_CHARACTER_NAME))
                    .objectName(resolveText(character.getObjectName(), DEFAULT_OBJECT_NAME))
                    .personality(PersonalityContext.from(character.getPersonality()))
                    .speakingStyle(resolveText(character.getSpeakingStyle(), DEFAULT_SPEAKING_STYLE))
                    .voiceType(resolveText(character.getVoiceType(), DEFAULT_VOICE_TYPE))
                    .lastChatAt(character.getLastChatAt())
                    .lastTimerMinutes(character.getLastTimerMinutes())
                    .build();
        }

        private static String resolveText(String value, String fallback) {
            if (value == null || value.isBlank()) {
                return fallback;
            }
            return value;
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class PersonalityContext {
        private final Long personalityId;
        private final String personalityName;

        public static PersonalityContext from(Personality personality) {
            return PersonalityContext.builder()
                    .personalityId(personality.getId())
                    .personalityName(personality.getPersonalityName())
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class HiddenPromptContext {
        private final Long hiddenPromptId;
        private final String prompt;

        public static HiddenPromptContext from(HiddenPrompt hiddenPrompt) {
            return HiddenPromptContext.builder()
                    .hiddenPromptId(hiddenPrompt.getId())
                    .prompt(hiddenPrompt.getPrompt())
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class MessageContext {
        private final Long chatMessageId;
        private final SenderType senderType;
        private final String content;
        private final Integer responseLatencyMs;
        private final Boolean isInterrupted;
        private final LocalDateTime createdAt;

        public static MessageContext from(ChatMessage chatMessage) {
            return MessageContext.builder()
                    .chatMessageId(chatMessage.getId())
                    .senderType(chatMessage.getSenderType())
                    .content(chatMessage.getContent())
                    .responseLatencyMs(chatMessage.getResponseLatencyMs())
                    .isInterrupted(chatMessage.getIsInterrupted())
                    .createdAt(chatMessage.getCreatedAt())
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class PastSessionContext {
        private final Long chatSessionId;
        private final Long characterId;
        private final Integer requestedTimerMinutes;
        private final Integer actualDurationSeconds;
        private final LocalDateTime startedAt;
        private final LocalDateTime endedAt;
        private final String conversationSummary;

        public static PastSessionContext from(ChatSession chatSession) {
            return PastSessionContext.builder()
                    .chatSessionId(chatSession.getId())
                    .characterId(chatSession.getCharacter().getId())
                    .requestedTimerMinutes(chatSession.getRequestedTimerMinutes())
                    .actualDurationSeconds(chatSession.getActualDurationSeconds())
                    .startedAt(chatSession.getStartedAt())
                    .endedAt(chatSession.getEndedAt())
                    .conversationSummary(chatSession.getConversationSummary())
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class PastMessageContext {
        private final Long chatMessageId;
        private final Long chatSessionId;
        private final SenderType senderType;
        private final String content;
        private final LocalDateTime createdAt;
        private final Double similarityScore;

        public static PastMessageContext fromRecentMessage(ChatMessage chatMessage) {
            return PastMessageContext.builder()
                    .chatMessageId(chatMessage.getId())
                    .chatSessionId(chatMessage.getChatSession().getId())
                    .senderType(chatMessage.getSenderType())
                    .content(chatMessage.getContent())
                    .createdAt(chatMessage.getCreatedAt())
                    .similarityScore(0.0)
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class ParentReportContext {
        private final Long reportId;
        private final Integer reportYear;
        private final Integer reportWeek;
        private final LocalDate periodStartDate;
        private final LocalDate periodEndDate;
        private final Integer totalChatSessions;
        private final Integer totalChatDurationSeconds;
        private final Integer daysAfterBirth;
        private final Integer developmentLevelSnapshot;
        private final String developmentSummary;
        private final String parentingRecommendationSummary;
        private final List<ReportKeywordContext> keywords;
        private final List<ReportGuideContext> guides;

        public static ParentReportContext of(
                Report report,
                List<ReportKeywordContext> keywords,
                List<ReportGuideContext> guides) {
            return ParentReportContext.builder()
                    .reportId(report.getId())
                    .reportYear(report.getPeriodStartDate().getYear())
                    .reportWeek(report.getPeriodStartDate().get(java.time.temporal.WeekFields.ISO.weekOfWeekBasedYear()))
                    .periodStartDate(report.getPeriodStartDate())
                    .periodEndDate(report.getPeriodEndDate())
                    .totalChatSessions(report.getTotalChatSessions())
                    .totalChatDurationSeconds(report.getTotalChatDurationSeconds())
                    .daysAfterBirth(report.getDaysAfterBirth())
                    .developmentLevelSnapshot(report.getDevelopmentLevelSnapshot())
                    .developmentSummary(report.getDevelopmentSummary())
                    .parentingRecommendationSummary(report.getParentingRecommendationSummary())
                    .keywords(keywords)
                    .guides(guides)
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class ReportKeywordContext {
        private final Long reportKeywordId;
        private final String keyword;
        private final Integer frequency;

        public static ReportKeywordContext from(ReportKeyword keyword) {
            return ReportKeywordContext.builder()
                    .reportKeywordId(keyword.getId())
                    .keyword(keyword.getKeyword())
                    .frequency(keyword.getFrequency())
                    .build();
        }
    }

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class ReportGuideContext {
        private final Long reportGuideId;
        private final Category category;
        private final String content;

        public static ReportGuideContext of(ReportGuide guide, String content) {
            return ReportGuideContext.builder()
                    .reportGuideId(guide.getId())
                    .category(guide.getCategory())
                    .content(content)
                    .build();
        }
    }
}
