package com.samulnori.bbaekkom.domain.report.service;

import com.samulnori.bbaekkom.common.enums.Category;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.domain.character.entity.HiddenPrompt;
import com.samulnori.bbaekkom.domain.character.repository.HiddenPromptRepository;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatMessageRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import com.samulnori.bbaekkom.domain.profile.repository.ProfileRepository;
import com.samulnori.bbaekkom.domain.report.client.ReportAiClient;
import com.samulnori.bbaekkom.domain.report.client.dto.request.ReportAiGenerateRequest;
import com.samulnori.bbaekkom.domain.report.client.dto.response.ReportAiGenerateResponse;
import com.samulnori.bbaekkom.domain.report.dto.response.WeeklyReportGenerationResponse;
import com.samulnori.bbaekkom.domain.report.entity.Emotion;
import com.samulnori.bbaekkom.domain.report.entity.Report;
import com.samulnori.bbaekkom.domain.report.entity.ReportDevelopmentLevel;
import com.samulnori.bbaekkom.domain.report.entity.ReportEmotion;
import com.samulnori.bbaekkom.domain.report.entity.ReportGuide;
import com.samulnori.bbaekkom.domain.report.entity.ReportKeyword;
import com.samulnori.bbaekkom.domain.report.repository.EmotionRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportDevelopmentLevelRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportEmotionRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportGuideRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportKeywordRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportRepository;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReportGenerationService {

    private static final int MAX_AI_RESPONSE_ATTEMPTS = 3;

    private final ProfileRepository profileRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final HiddenPromptRepository hiddenPromptRepository;
    private final ReportRepository reportRepository;
    private final ReportKeywordRepository reportKeywordRepository;
    private final ReportGuideRepository reportGuideRepository;
    private final ReportEmotionRepository reportEmotionRepository;
    private final ReportDevelopmentLevelRepository reportDevelopmentLevelRepository;
    private final EmotionRepository emotionRepository;
    private final ReportAiClient reportAiClient;
    private final TransactionTemplate transactionTemplate;
    private final OwnershipValidator ownershipValidator;

    public WeeklyReportGenerationBatchResult generateWeeklyReports(LocalDate generationDate) {
        ReportPeriod reportPeriod = ReportPeriod.from(generationDate);
        WeeklyReportGenerationCounter counter = new WeeklyReportGenerationCounter();

        profileRepository.findAll()
                .forEach(profile -> generateWeeklyReportSafely(
                        profile,
                        reportPeriod,
                        counter));

        return new WeeklyReportGenerationBatchResult(
                counter.getRequestedCount(),
                counter.getCompletedCount());
    }

    public WeeklyReportGenerationResponse generateWeeklyReport(
            Long userId,
            Long profileId,
            LocalDate generationDate) {
        ReportPeriod reportPeriod = ReportPeriod.from(generationDate);
        Profile profile = ownershipValidator.validateProfileOwner(profileId, userId);

        List<ChatSession> chatSessions = chatSessionRepository.findEndedSessionsByProfileIdAndEndedAtRange(
                profile.getId(),
                reportPeriod.periodStartDateTime(),
                reportPeriod.periodEndExclusiveDateTime());
        if (chatSessions.isEmpty()) {
            return createSkippedResponse(profile, reportPeriod, "NO_ENDED_CHAT_SESSIONS");
        }

        return generateWeeklyReport(profile, reportPeriod, chatSessions, null);
    }

    private void generateWeeklyReportSafely(
            Profile profile,
            ReportPeriod reportPeriod,
            WeeklyReportGenerationCounter counter) {
        try {
            WeeklyReportGenerationResponse response = generateWeeklyReportIfNeeded(profile, reportPeriod, counter);
            if (response != null && Boolean.TRUE.equals(response.getGenerated())) {
                counter.increaseCompletedCount();
            }
        } catch (RuntimeException e) {
            log.warn(
                    "Weekly report generation failed - profileId: {}, periodStartDate: {}, periodEndDate: {}",
                    profile.getId(),
                    reportPeriod.periodStartDate(),
                    reportPeriod.periodEndDate(),
                    e);
        }
    }

    private WeeklyReportGenerationResponse generateWeeklyReportIfNeeded(
            Profile profile,
            ReportPeriod reportPeriod,
            WeeklyReportGenerationCounter counter) {
        if (reportRepository.existsByProfileIdAndPeriodStartDateAndPeriodEndDate(
                profile.getId(),
                reportPeriod.periodStartDate(),
                reportPeriod.periodEndDate())) {
            return createAlreadyExistsResponse(profile, reportPeriod);
        }

        List<ChatSession> chatSessions = chatSessionRepository.findEndedSessionsByProfileIdAndEndedAtRange(
                profile.getId(),
                reportPeriod.periodStartDateTime(),
                reportPeriod.periodEndExclusiveDateTime());
        if (chatSessions.isEmpty()) {
            return createSkippedResponse(profile, reportPeriod, "NO_ENDED_CHAT_SESSIONS");
        }

        return generateWeeklyReport(profile, reportPeriod, chatSessions, counter);
    }

    private WeeklyReportGenerationResponse generateWeeklyReport(
            Profile profile,
            ReportPeriod reportPeriod,
            List<ChatSession> chatSessions,
            WeeklyReportGenerationCounter counter) {

        ReportAiGenerateRequest request = createRequest(profile, chatSessions);
        if (counter != null) {
            counter.increaseRequestedCount();
        }
        ReportAiGenerateResponse response = generateValidatedReport(profile, request);
        Report report = transactionTemplate.execute(
                status -> saveReport(profile, reportPeriod, chatSessions, response));
        return WeeklyReportGenerationResponse.builder()
                .profileId(profile.getId())
                .reportId(report == null ? null : report.getId())
                .periodStartDate(reportPeriod.periodStartDate())
                .periodEndDate(reportPeriod.periodEndDate())
                .generated(true)
                .reason("GENERATED")
                .build();
    }

    private ReportAiGenerateRequest createRequest(Profile profile, List<ChatSession> chatSessions) {
        Map<Long, List<ChatMessage>> messagesBySessionId = findMessagesBySessionId(chatSessions);
        Map<Long, List<String>> promptsByCharacterId = findPromptsByCharacterId(chatSessions);

        List<ReportAiGenerateRequest.ChatHistory> chatHistory = chatSessions.stream()
                .map(chatSession -> createChatHistory(
                        chatSession,
                        messagesBySessionId.getOrDefault(chatSession.getId(), Collections.emptyList()),
                        promptsByCharacterId.getOrDefault(chatSession.getCharacter().getId(), Collections.emptyList())))
                .toList();

        return ReportAiGenerateRequest.builder()
                .profileId(profile.getId())
                .name(profile.getName())
                .birthDate(profile.getBirthDate())
                .gender(profile.getGender())
                .developmentLevel(profile.getDevelopmentLevel())
                .chatHistory(chatHistory)
                .build();
    }

    private Map<Long, List<ChatMessage>> findMessagesBySessionId(List<ChatSession> chatSessions) {
        List<Long> chatSessionIds = chatSessions.stream()
                .map(ChatSession::getId)
                .toList();

        return chatMessageRepository.findAllByChatSessionIdsOrderBySessionIdAndIdAsc(chatSessionIds).stream()
                .collect(Collectors.groupingBy(chatMessage -> chatMessage.getChatSession().getId()));
    }

    private Map<Long, List<String>> findPromptsByCharacterId(List<ChatSession> chatSessions) {
        List<Long> characterIds = chatSessions.stream()
                .map(chatSession -> chatSession.getCharacter().getId())
                .distinct()
                .toList();

        if (characterIds.isEmpty()) {
            return Collections.emptyMap();
        }

        return hiddenPromptRepository.findAllByCharacterIdInOrderByCharacterIdAscIdAsc(characterIds).stream()
                .collect(Collectors.groupingBy(
                        hiddenPrompt -> hiddenPrompt.getCharacter().getId(),
                        Collectors.mapping(HiddenPrompt::getPrompt, Collectors.toList())));
    }

    private ReportAiGenerateRequest.ChatHistory createChatHistory(
            ChatSession chatSession,
            List<ChatMessage> messages,
            List<String> hiddenPrompts) {
        return ReportAiGenerateRequest.ChatHistory.builder()
                .characterInfo(createCharacterInfo(chatSession, hiddenPrompts))
                .chatSessionId(chatSession.getId())
                .startAt(chatSession.getStartedAt())
                .endAt(chatSession.getEndedAt())
                .messages(messages.stream()
                        .map(this::createMessage)
                        .toList())
                .build();
    }

    private ReportAiGenerateRequest.CharacterInfo createCharacterInfo(
            ChatSession chatSession,
            List<String> hiddenPrompts) {
        return ReportAiGenerateRequest.CharacterInfo.builder()
                .characterId(chatSession.getCharacter().getId())
                .personalityName(chatSession.getCharacter().getPersonality().getPersonalityName())
                .hiddenPrompt(hiddenPrompts)
                .build();
    }

    private ReportAiGenerateRequest.Message createMessage(ChatMessage chatMessage) {
        return ReportAiGenerateRequest.Message.builder()
                .chatMessageId(chatMessage.getId())
                .senderType(chatMessage.getSenderType())
                .content(chatMessage.getContent())
                .build();
    }

    private ReportAiGenerateResponse generateValidatedReport(
            Profile profile,
            ReportAiGenerateRequest request) {
        BbaekkomException lastException = null;

        for (int attempt = 1; attempt <= MAX_AI_RESPONSE_ATTEMPTS; attempt++) {
            try {
                ReportAiGenerateResponse response = reportAiClient.generateReport(request);
                validateAiResponse(profile, response);
                return response;
            } catch (BbaekkomException e) {
                if (e.getErrorCode() != ErrorCode.AI_SERVER_RESPONSE_ERROR) {
                    throw e;
                }
                lastException = e;
                log.warn(
                        "Invalid AI weekly report response - profileId: {}, attempt: {}/{}",
                        profile.getId(),
                        attempt,
                        MAX_AI_RESPONSE_ATTEMPTS);
            }
        }

        log.error(
                "AI weekly report response validation failed after retries - profileId: {}, attempts: {}",
                profile.getId(),
                MAX_AI_RESPONSE_ATTEMPTS);
        throw lastException == null
                ? new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR)
                : lastException;
    }

    private void validateAiResponse(Profile profile, ReportAiGenerateResponse response) {
        if (response == null || response.getProfileId() == null || !response.getProfileId().equals(profile.getId())) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        validateKeywords(response.getKeywords());
        validateParentingRecommendation(response.getParentingRecommendation());
        validateEmotionState(response.getEmotionState());
        validateDevelopmentStatus(response.getDevelopmentStatus());
    }

    private void validateKeywords(ReportAiGenerateResponse.KeywordResponse keywords) {
        if (keywords == null || keywords.getTotalWordsSpoken() == null || keywords.getTopWords() == null) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        keywords.getTopWords().forEach(topWord -> {
            if (topWord == null || isBlank(topWord.getKeyword()) || topWord.getFrequency() == null) {
                throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
            }
        });
    }

    private void validateParentingRecommendation(
            ReportAiGenerateResponse.ParentingRecommendationResponse parentingRecommendation) {
        if (parentingRecommendation == null
                || parentingRecommendation.getParentingGuides() == null
                || isBlank(parentingRecommendation.getParentingRecommendationSummary())) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        parentingRecommendation.getParentingGuides().forEach(parentingGuide -> {
            if (parentingGuide == null
                    || isBlank(parentingGuide.getCategory())
                    || parentingGuide.getContent() == null) {
                throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
            }
        });
    }

    private void validateEmotionState(ReportAiGenerateResponse.EmotionStateResponse emotionState) {
        if (emotionState == null
                || emotionState.getEmotionScores() == null
                || emotionState.getEmotionScores().size() != 3
                || isBlank(emotionState.getEmotionSummary())) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        emotionState.getEmotionScores().forEach(emotionScore -> {
            if (emotionScore == null || isBlank(emotionScore.getEmotionName()) || emotionScore.getScore() == null) {
                throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
            }
        });
    }

    private void validateDevelopmentStatus(ReportAiGenerateResponse.DevelopmentStatusResponse developmentStatus) {
        if (developmentStatus == null
                || developmentStatus.getMluScore() == null
                || developmentStatus.getSentenceCompletenessPct() == null
                || developmentStatus.getContextUnderstandingScore() == null
                || isBlank(developmentStatus.getDevelopmentSummary())) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private Report saveReport(
            Profile profile,
            ReportPeriod reportPeriod,
            List<ChatSession> chatSessions,
            ReportAiGenerateResponse response) {
        Report report = reportRepository.save(Report.create(
                profile,
                reportPeriod.periodStartDate(),
                reportPeriod.periodEndDate(),
                chatSessions.size(),
                calculateTotalDurationSeconds(chatSessions),
                response.getKeywords().getTotalWordsSpoken(),
                response.getParentingRecommendation().getParentingRecommendationSummary(),
                response.getEmotionState().getEmotionSummary(),
                response.getDevelopmentStatus().getDevelopmentSummary()));

        saveKeywords(report, response.getKeywords().getTopWords());
        saveGuides(report, response.getParentingRecommendation().getParentingGuides());
        saveEmotions(report, response.getEmotionState().getEmotionScores());
        saveDevelopmentLevel(report, response.getDevelopmentStatus());
        return report;
    }

    private Integer calculateTotalDurationSeconds(List<ChatSession> chatSessions) {
        return chatSessions.stream()
                .mapToInt(this::resolveDurationSeconds)
                .sum();
    }

    private int resolveDurationSeconds(ChatSession chatSession) {
        if (chatSession.getActualDurationSeconds() != null) {
            return chatSession.getActualDurationSeconds();
        }
        return (int) Math.max(0, Duration.between(chatSession.getStartedAt(), chatSession.getEndedAt()).getSeconds());
    }

    private void saveKeywords(
            Report report,
            List<ReportAiGenerateResponse.TopWordResponse> topWords) {
        List<ReportKeyword> reportKeywords = topWords.stream()
                .map(topWord -> ReportKeyword.create(report, topWord.getKeyword(), topWord.getFrequency()))
                .toList();
        reportKeywordRepository.saveAll(reportKeywords);
    }

    private void saveGuides(
            Report report,
            List<ReportAiGenerateResponse.ParentingGuideResponse> parentingGuides) {
        List<ReportGuide> reportGuides = parentingGuides.stream()
                .map(parentingGuide -> ReportGuide.create(
                        report,
                        Category.valueOf(parentingGuide.getCategory()),
                        parentingGuide.getContent()))
                .toList();
        reportGuideRepository.saveAll(reportGuides);
    }

    private void saveEmotions(
            Report report,
            List<ReportAiGenerateResponse.EmotionScoreResponse> emotionScores) {
        Map<String, Emotion> emotionsByName = findEmotionsByName(
                emotionScores.stream()
                        .map(ReportAiGenerateResponse.EmotionScoreResponse::getEmotionName)
                        .toList());

        List<ReportEmotion> reportEmotions = emotionScores.stream()
                .map(emotionScore -> ReportEmotion.create(
                        report,
                        resolveEmotion(emotionsByName, emotionScore.getEmotionName()),
                        emotionScore.getScore()))
                .toList();
        reportEmotionRepository.saveAll(reportEmotions);
    }

    private Map<String, Emotion> findEmotionsByName(Collection<String> emotionNames) {
        return emotionRepository.findAllByEmotionNameIn(emotionNames).stream()
                .collect(Collectors.toMap(Emotion::getEmotionName, Function.identity()));
    }

    private Emotion resolveEmotion(Map<String, Emotion> emotionsByName, String emotionName) {
        Emotion emotion = emotionsByName.get(emotionName);
        if (emotion == null) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        return emotion;
    }

    private void saveDevelopmentLevel(
            Report report,
            ReportAiGenerateResponse.DevelopmentStatusResponse developmentStatus) {
        reportDevelopmentLevelRepository.save(ReportDevelopmentLevel.create(
                report,
                developmentStatus.getSentenceCompletenessPct(),
                developmentStatus.getContextUnderstandingScore(),
                developmentStatus.getMluScore()));
    }

    private WeeklyReportGenerationResponse createSkippedResponse(
            Profile profile,
            ReportPeriod reportPeriod,
            String reason) {
        return WeeklyReportGenerationResponse.builder()
                .profileId(profile.getId())
                .reportId(null)
                .periodStartDate(reportPeriod.periodStartDate())
                .periodEndDate(reportPeriod.periodEndDate())
                .generated(false)
                .reason(reason)
                .build();
    }

    private WeeklyReportGenerationResponse createAlreadyExistsResponse(
            Profile profile,
            ReportPeriod reportPeriod) {
        Long reportId = reportRepository.findFirstByProfileIdAndPeriodStartDateAndPeriodEndDateOrderByIdDesc(
                        profile.getId(),
                        reportPeriod.periodStartDate(),
                        reportPeriod.periodEndDate())
                .map(Report::getId)
                .orElse(null);

        return WeeklyReportGenerationResponse.builder()
                .profileId(profile.getId())
                .reportId(reportId)
                .periodStartDate(reportPeriod.periodStartDate())
                .periodEndDate(reportPeriod.periodEndDate())
                .generated(false)
                .reason("ALREADY_EXISTS")
                .build();
    }

    private record ReportPeriod(
            LocalDate periodStartDate,
            LocalDate periodEndDate,
            LocalDateTime periodStartDateTime,
            LocalDateTime periodEndExclusiveDateTime) {

        private static ReportPeriod from(LocalDate generationDate) {
            LocalDate periodStartDate = generationDate.minusWeeks(1);
            LocalDate periodEndDate = generationDate.minusDays(1);
            return new ReportPeriod(
                    periodStartDate,
                    periodEndDate,
                    periodStartDate.atStartOfDay(),
                    generationDate.atStartOfDay());
        }
    }

    public record WeeklyReportGenerationBatchResult(
            int requestedCount,
            int completedCount) {
    }

    private static class WeeklyReportGenerationCounter {

        private int requestedCount;
        private int completedCount;

        private void increaseRequestedCount() {
            requestedCount++;
        }

        private void increaseCompletedCount() {
            completedCount++;
        }

        private int getRequestedCount() {
            return requestedCount;
        }

        private int getCompletedCount() {
            return completedCount;
        }
    }
}
