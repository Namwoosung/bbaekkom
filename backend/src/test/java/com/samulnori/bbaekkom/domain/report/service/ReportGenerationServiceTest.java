package com.samulnori.bbaekkom.domain.report.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.samulnori.bbaekkom.common.enums.Gender;
import com.samulnori.bbaekkom.common.enums.SenderType;
import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.entity.HiddenPrompt;
import com.samulnori.bbaekkom.domain.character.entity.Personality;
import com.samulnori.bbaekkom.domain.character.repository.HiddenPromptRepository;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatMessageRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import com.samulnori.bbaekkom.domain.profile.repository.ProfileRepository;
import com.samulnori.bbaekkom.domain.report.client.ReportAiClient;
import com.samulnori.bbaekkom.domain.report.client.dto.response.ReportAiGenerateResponse;
import com.samulnori.bbaekkom.domain.report.dto.ReportGuideContentDto;
import com.samulnori.bbaekkom.domain.report.entity.Emotion;
import com.samulnori.bbaekkom.domain.report.entity.Report;
import com.samulnori.bbaekkom.domain.report.repository.EmotionRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportDevelopmentLevelRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportEmotionRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportGuideRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportKeywordRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.quality.Strictness;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ReportGenerationServiceTest {

    @Mock
    private ProfileRepository profileRepository;
    @Mock
    private ChatSessionRepository chatSessionRepository;
    @Mock
    private ChatMessageRepository chatMessageRepository;
    @Mock
    private HiddenPromptRepository hiddenPromptRepository;
    @Mock
    private ReportRepository reportRepository;
    @Mock
    private ReportKeywordRepository reportKeywordRepository;
    @Mock
    private ReportGuideRepository reportGuideRepository;
    @Mock
    private ReportEmotionRepository reportEmotionRepository;
    @Mock
    private ReportDevelopmentLevelRepository reportDevelopmentLevelRepository;
    @Mock
    private EmotionRepository emotionRepository;
    @Mock
    private ReportAiClient reportAiClient;
    @Mock
    private TransactionTemplate transactionTemplate;
    @Mock
    private OwnershipValidator ownershipValidator;
    @Mock
    private Profile profile;

    private ReportGenerationService reportGenerationService;

    @BeforeEach
    void setUp() {
        reportGenerationService = new ReportGenerationService(
                profileRepository,
                chatSessionRepository,
                chatMessageRepository,
                hiddenPromptRepository,
                reportRepository,
                reportKeywordRepository,
                reportGuideRepository,
                reportEmotionRepository,
                reportDevelopmentLevelRepository,
                emotionRepository,
                reportAiClient,
                transactionTemplate,
                ownershipValidator);

        when(profile.getId()).thenReturn(1L);
        when(transactionTemplate.execute(any())).thenAnswer(invocation -> {
            TransactionCallback<?> action = invocation.getArgument(0);
            return action.doInTransaction(null);
        });
    }

    @Test
    void skipsProfileWhenWeeklyReportAlreadyExists() {
        LocalDate generationDate = LocalDate.of(2026, 5, 4);
        LocalDate periodStartDate = LocalDate.of(2026, 4, 27);
        LocalDate periodEndDate = LocalDate.of(2026, 5, 3);

        when(profileRepository.findAll()).thenReturn(List.of(profile));
        when(reportRepository.existsByProfileIdAndPeriodStartDateAndPeriodEndDate(
                1L,
                periodStartDate,
                periodEndDate)).thenReturn(true);

        reportGenerationService.generateWeeklyReports(generationDate);

        verifyNoInteractions(chatSessionRepository);
        verifyNoInteractions(reportAiClient);
    }

    @Test
    void skipsProfileWhenNoEndedSessionsExistInPreviousWeek() {
        LocalDate generationDate = LocalDate.of(2026, 5, 4);
        LocalDate periodStartDate = LocalDate.of(2026, 4, 27);
        LocalDate periodEndDate = LocalDate.of(2026, 5, 3);
        LocalDateTime startDateTime = LocalDateTime.of(2026, 4, 27, 0, 0);
        LocalDateTime endDateTime = LocalDateTime.of(2026, 5, 4, 0, 0);

        when(profileRepository.findAll()).thenReturn(List.of(profile));
        when(reportRepository.existsByProfileIdAndPeriodStartDateAndPeriodEndDate(
                1L,
                periodStartDate,
                periodEndDate)).thenReturn(false);
        when(chatSessionRepository.findEndedSessionsByProfileIdAndEndedAtRange(
                1L,
                startDateTime,
                endDateTime)).thenReturn(List.of());

        reportGenerationService.generateWeeklyReports(generationDate);

        verifyNoInteractions(reportAiClient);
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    void retriesAiRequestWhenRequiredResponseFieldIsMissingAndSavesValidResponse() {
        LocalDate generationDate = LocalDate.of(2026, 5, 4);
        LocalDate periodStartDate = LocalDate.of(2026, 4, 27);
        LocalDate periodEndDate = LocalDate.of(2026, 5, 3);
        LocalDateTime startDateTime = LocalDateTime.of(2026, 4, 27, 0, 0);
        LocalDateTime endDateTime = LocalDateTime.of(2026, 5, 4, 0, 0);
        ChatSession chatSession = createChatSession();
        ChatMessage chatMessage = createChatMessage(chatSession);
        HiddenPrompt hiddenPrompt = createHiddenPrompt(chatSession.getCharacter());
        ReportAiGenerateResponse invalidResponse = createInvalidResponse();
        ReportAiGenerateResponse validResponse = createValidResponse();
        List<Emotion> emotions = List.of(
                createEmotion("HAPPINESS"),
                createEmotion("ANGER"),
                createEmotion("SADNESS"));

        when(profile.getName()).thenReturn("하윤");
        when(profile.getBirthDate()).thenReturn(LocalDate.of(2021, 1, 29));
        when(profile.getGender()).thenReturn(Gender.FEMALE);
        when(profile.getDevelopmentLevel()).thenReturn(4);
        when(profileRepository.findAll()).thenReturn(List.of(profile));
        when(reportRepository.existsByProfileIdAndPeriodStartDateAndPeriodEndDate(
                1L,
                periodStartDate,
                periodEndDate)).thenReturn(false);
        when(chatSessionRepository.findEndedSessionsByProfileIdAndEndedAtRange(
                1L,
                startDateTime,
                endDateTime)).thenReturn(List.of(chatSession));
        when(chatMessageRepository.findAllByChatSessionIdsOrderBySessionIdAndIdAsc(List.of(1L)))
                .thenReturn(List.of(chatMessage));
        when(hiddenPromptRepository.findAllByCharacterIdInOrderByCharacterIdAscIdAsc(List.of(1L)))
                .thenReturn(List.of(hiddenPrompt));
        when(reportAiClient.generateReport(any())).thenReturn(invalidResponse, validResponse);
        when(reportRepository.save(any(Report.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(emotionRepository.findAllByEmotionNameIn(any())).thenReturn(emotions);

        ReportGenerationService.WeeklyReportGenerationBatchResult result =
                reportGenerationService.generateWeeklyReports(generationDate);

        assertThat(result.requestedCount()).isEqualTo(1);
        assertThat(result.completedCount()).isEqualTo(1);
        verify(reportAiClient, times(2)).generateReport(any());
        verify(reportRepository).save(any(Report.class));
    }

    private ChatSession createChatSession() {
        Personality personality = mock(Personality.class);
        Character character = mock(Character.class);
        ChatSession chatSession = mock(ChatSession.class);

        when(personality.getPersonalityName()).thenReturn("cheerful");
        when(character.getId()).thenReturn(1L);
        when(character.getPersonality()).thenReturn(personality);
        when(chatSession.getId()).thenReturn(1L);
        when(chatSession.getCharacter()).thenReturn(character);
        when(chatSession.getStartedAt()).thenReturn(LocalDateTime.of(2026, 4, 28, 13, 0));
        when(chatSession.getEndedAt()).thenReturn(LocalDateTime.of(2026, 4, 28, 13, 10));
        when(chatSession.getActualDurationSeconds()).thenReturn(600);
        return chatSession;
    }

    private ChatMessage createChatMessage(ChatSession chatSession) {
        ChatMessage chatMessage = mock(ChatMessage.class);

        when(chatMessage.getId()).thenReturn(1L);
        when(chatMessage.getChatSession()).thenReturn(chatSession);
        when(chatMessage.getSenderType()).thenReturn(SenderType.USER);
        when(chatMessage.getContent()).thenReturn("친구가 토끼 먼저 가져가서 속상했어.");
        return chatMessage;
    }

    private HiddenPrompt createHiddenPrompt(Character character) {
        HiddenPrompt hiddenPrompt = mock(HiddenPrompt.class);

        when(hiddenPrompt.getCharacter()).thenReturn(character);
        when(hiddenPrompt.getPrompt()).thenReturn("인형을 소중히 다루도록 알려준다.");
        return hiddenPrompt;
    }

    private ReportAiGenerateResponse createInvalidResponse() {
        ReportAiGenerateResponse response = mock(ReportAiGenerateResponse.class);

        when(response.getProfileId()).thenReturn(1L);
        when(response.getKeywords()).thenReturn(null);
        return response;
    }

    private ReportAiGenerateResponse createValidResponse() {
        ReportAiGenerateResponse response = mock(ReportAiGenerateResponse.class);
        ReportAiGenerateResponse.KeywordResponse keywords = mock(ReportAiGenerateResponse.KeywordResponse.class);
        ReportAiGenerateResponse.TopWordResponse topWord = mock(ReportAiGenerateResponse.TopWordResponse.class);
        ReportAiGenerateResponse.ParentingRecommendationResponse parentingRecommendation =
                mock(ReportAiGenerateResponse.ParentingRecommendationResponse.class);
        ReportAiGenerateResponse.ParentingGuideResponse parentingGuide =
                mock(ReportAiGenerateResponse.ParentingGuideResponse.class);
        ReportAiGenerateResponse.EmotionStateResponse emotionState =
                mock(ReportAiGenerateResponse.EmotionStateResponse.class);
        ReportAiGenerateResponse.EmotionScoreResponse happiness = createEmotionScore("HAPPINESS", "0.50");
        ReportAiGenerateResponse.EmotionScoreResponse anger = createEmotionScore("ANGER", "0.30");
        ReportAiGenerateResponse.EmotionScoreResponse sadness = createEmotionScore("SADNESS", "0.20");
        ReportAiGenerateResponse.DevelopmentStatusResponse developmentStatus =
                mock(ReportAiGenerateResponse.DevelopmentStatusResponse.class);

        when(response.getProfileId()).thenReturn(1L);
        when(response.getKeywords()).thenReturn(keywords);
        when(response.getParentingRecommendation()).thenReturn(parentingRecommendation);
        when(response.getEmotionState()).thenReturn(emotionState);
        when(response.getDevelopmentStatus()).thenReturn(developmentStatus);

        when(keywords.getTotalWordsSpoken()).thenReturn(10);
        when(keywords.getTopWords()).thenReturn(List.of(topWord));
        when(topWord.getKeyword()).thenReturn("토끼");
        when(topWord.getFrequency()).thenReturn(2);

        when(parentingRecommendation.getParentingGuides()).thenReturn(List.of(parentingGuide));
        when(parentingRecommendation.getParentingRecommendationSummary()).thenReturn("요약");
        when(parentingGuide.getCategory()).thenReturn("COMMUNICATION");
        when(parentingGuide.getContent()).thenReturn(ReportGuideContentDto.builder()
                .observation("관찰")
                .guides(List.of())
                .build());

        when(emotionState.getEmotionScores()).thenReturn(List.of(happiness, anger, sadness));
        when(emotionState.getEmotionSummary()).thenReturn("감정 요약");

        when(developmentStatus.getMluScore()).thenReturn(new BigDecimal("4.04"));
        when(developmentStatus.getSentenceCompletenessPct()).thenReturn(new BigDecimal("91.24"));
        when(developmentStatus.getContextUnderstandingScore()).thenReturn(new BigDecimal("4.55"));
        when(developmentStatus.getDevelopmentSummary()).thenReturn("발달 요약");
        return response;
    }

    private ReportAiGenerateResponse.EmotionScoreResponse createEmotionScore(String emotionName, String score) {
        ReportAiGenerateResponse.EmotionScoreResponse emotionScore =
                mock(ReportAiGenerateResponse.EmotionScoreResponse.class);

        when(emotionScore.getEmotionName()).thenReturn(emotionName);
        when(emotionScore.getScore()).thenReturn(new BigDecimal(score));
        return emotionScore;
    }

    private Emotion createEmotion(String emotionName) {
        Emotion emotion = mock(Emotion.class);

        when(emotion.getEmotionName()).thenReturn(emotionName);
        return emotion;
    }

}
