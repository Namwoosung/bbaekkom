package com.samulnori.bbaekkom.domain.chat.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.samulnori.bbaekkom.domain.character.repository.HiddenPromptRepository;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiTalkContextRequest;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatAiTalkContextQueryRepository;
import com.samulnori.bbaekkom.domain.report.entity.Report;
import com.samulnori.bbaekkom.domain.report.repository.ReportGuideRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportKeywordRepository;
import com.samulnori.bbaekkom.domain.report.repository.ReportRepository;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class ChatAiTalkContextAssembler {

    private static final int LOOKBACK_DAYS = 30;
    private static final int MAX_CURRENT_SESSION_MESSAGES = 50;
    private static final int MAX_PAST_SESSIONS = 3;
    private static final int MAX_PAST_MESSAGES = 20;
    private static final int MAX_PARENT_REPORTS = 2;

    private final HiddenPromptRepository hiddenPromptRepository;
    private final ChatAiTalkContextQueryRepository chatAiTalkContextQueryRepository;
    private final ReportRepository reportRepository;
    private final ReportKeywordRepository reportKeywordRepository;
    private final ReportGuideRepository reportGuideRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public ChatAiTalkContextRequest assemble(ChatSession chatSession) {
        LocalDateTime now = LocalDateTime.now();
        Long profileId = chatSession.getCharacter().getProfile().getId();

        return ChatAiTalkContextRequest.builder()
                .session(ChatAiTalkContextRequest.Session.from(chatSession, now))
                .profile(ChatAiTalkContextRequest.ProfileContext.from(chatSession.getCharacter().getProfile()))
                .character(ChatAiTalkContextRequest.CharacterContext.from(chatSession.getCharacter()))
                .hiddenPrompts(hiddenPromptRepository.findAllByCharacterId(chatSession.getCharacter().getId()).stream()
                        .map(ChatAiTalkContextRequest.HiddenPromptContext::from)
                        .toList())
                .currentSessionMessages(findCurrentSessionMessages(chatSession.getId()))
                .pastSessions(findPastSessions(profileId, chatSession.getId(), now))
                .pastMessages(findPastMessages(profileId, chatSession, now))
                .parentReports(findParentReports(profileId, now))
                .build();
    }

    private List<ChatAiTalkContextRequest.MessageContext> findCurrentSessionMessages(Long chatSessionId) {
        return chatAiTalkContextQueryRepository.findRecentCurrentSessionMessages(
                        chatSessionId,
                        MAX_CURRENT_SESSION_MESSAGES)
                .stream()
                .sorted(Comparator.comparing(ChatMessage::getCreatedAt)
                        .thenComparing(ChatMessage::getId))
                .map(ChatAiTalkContextRequest.MessageContext::from)
                .toList();
    }

    private List<ChatAiTalkContextRequest.PastSessionContext> findPastSessions(
            Long profileId,
            Long currentChatSessionId,
            LocalDateTime now) {
        return chatAiTalkContextQueryRepository.findRecentPastSessions(
                        profileId,
                        currentChatSessionId,
                        now.minusDays(LOOKBACK_DAYS),
                        now.plusSeconds(1),
                        MAX_PAST_SESSIONS)
                .stream()
                .map(ChatAiTalkContextRequest.PastSessionContext::from)
                .toList();
    }

    private List<ChatAiTalkContextRequest.PastMessageContext> findPastMessages(
            Long profileId,
            ChatSession chatSession,
            LocalDateTime now) {
        List<ChatMessage> messages = chatAiTalkContextQueryRepository.findRecentPastMessages(
                profileId,
                chatSession.getCharacter().getId(),
                chatSession.getId(),
                now.minusDays(LOOKBACK_DAYS),
                now.plusSeconds(1),
                MAX_PAST_MESSAGES);

        return messages.stream()
                .sorted(Comparator.comparing(ChatMessage::getCreatedAt)
                        .thenComparing(ChatMessage::getId))
                .map(ChatAiTalkContextRequest.PastMessageContext::fromRecentMessage)
                .toList();
    }

    private List<ChatAiTalkContextRequest.ParentReportContext> findParentReports(
            Long profileId,
            LocalDateTime now) {
        List<Report> reports = reportRepository.findByProfileIdAndCreatedAtRange(
                profileId,
                now.minusDays(LOOKBACK_DAYS),
                now.plusSeconds(1));

        return reports.stream()
                .sorted(Comparator.comparing(Report::getCreatedAt).reversed())
                .limit(MAX_PARENT_REPORTS)
                .map(report -> ChatAiTalkContextRequest.ParentReportContext.of(
                        report,
                        reportKeywordRepository.findByReportIdOrderByFrequencyDesc(report.getId()).stream()
                                .map(ChatAiTalkContextRequest.ReportKeywordContext::from)
                                .toList(),
                        reportGuideRepository.findByReportId(report.getId()).stream()
                                .map(guide -> ChatAiTalkContextRequest.ReportGuideContext.of(
                                        guide,
                                        serializeGuideContent(guide.getContent())))
                                .toList()))
                .toList();
    }

    private String serializeGuideContent(Object content) {
        try {
            return objectMapper.writeValueAsString(content);
        } catch (JsonProcessingException e) {
            return String.valueOf(content);
        }
    }
}
