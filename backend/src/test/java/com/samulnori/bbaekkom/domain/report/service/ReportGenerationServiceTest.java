package com.samulnori.bbaekkom.domain.report.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.domain.character.repository.HiddenPromptRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatMessageRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import com.samulnori.bbaekkom.domain.profile.repository.ProfileRepository;
import com.samulnori.bbaekkom.domain.report.client.ReportAiClient;
import com.samulnori.bbaekkom.domain.report.entity.Report;
import com.samulnori.bbaekkom.domain.report.repository.EmotionRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportDevelopmentLevelRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportEmotionRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportGuideRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportKeywordRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.quality.Strictness;
import org.springframework.transaction.TransactionStatus;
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
        doAnswer(invocation -> {
            Consumer<TransactionStatus> action = invocation.getArgument(0);
            action.accept(null);
            return null;
        }).when(transactionTemplate).executeWithoutResult(any());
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
    void testEndpointFlowSkipsProfileWhenNoEndedSessionsExistInPreviousWeek() {
        Long userId = 10L;
        LocalDate generationDate = LocalDate.of(2026, 5, 4);
        LocalDate periodStartDate = LocalDate.of(2026, 4, 27);
        LocalDate periodEndDate = LocalDate.of(2026, 5, 3);
        LocalDateTime startDateTime = LocalDateTime.of(2026, 4, 27, 0, 0);
        LocalDateTime endDateTime = LocalDateTime.of(2026, 5, 4, 0, 0);

        when(ownershipValidator.validateProfileOwner(1L, userId)).thenReturn(profile);
        when(reportRepository.existsByProfileIdAndPeriodStartDateAndPeriodEndDate(
                1L,
                periodStartDate,
                periodEndDate)).thenReturn(false);
        when(chatSessionRepository.findEndedSessionsByProfileIdAndEndedAtRange(
                1L,
                startDateTime,
                endDateTime)).thenReturn(List.of());

        reportGenerationService.generateWeeklyReport(userId, 1L, generationDate);

        verifyNoInteractions(reportAiClient);
        verify(reportRepository, never()).save(any(Report.class));
    }
}
