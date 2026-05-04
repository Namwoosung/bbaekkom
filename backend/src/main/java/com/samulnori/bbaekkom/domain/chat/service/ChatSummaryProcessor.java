package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.SqidsUtils;
import com.samulnori.bbaekkom.domain.chat.client.ChatAiSummaryClient;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiSummaryRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiSummaryResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatMessageRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatSummaryProcessor {

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatAiSummaryClient chatAiSummaryClient;
    private final ChatSummaryPersistenceService chatSummaryPersistenceService;
    private final SqidsUtils sqidsUtils;

    public void process(Long chatSessionId) {
        try {
            ChatSession chatSession = chatSessionRepository.findByIdWithProfile(chatSessionId)
                    .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

            if (chatSession.getIsActive()) {
                log.warn("Chat summary skipped because session is active - chatSessionId: {}", chatSessionId);
                return;
            }

            List<ChatMessage> messages = chatMessageRepository.findAllByChatSessionIdOrderByIdAsc(chatSessionId);
            if (messages.isEmpty()) {
                log.warn("Chat summary skipped because messages are empty - chatSessionId: {}", chatSessionId);
                return;
            }

            ChatAiSummaryRequest request = ChatAiSummaryRequest.of(
                    sqidsUtils.encode(chatSession.getId()),
                    chatSession,
                    messages);
            ChatAiSummaryResponse response = chatAiSummaryClient.summarize(request);

            if (response.getConversationSummary() == null || response.getConversationSummary().isBlank()) {
                log.warn("Chat summary skipped because AI summary is blank - chatSessionId: {}", chatSessionId);
                return;
            }

            chatSummaryPersistenceService.saveConversationSummary(chatSessionId, response.getConversationSummary());

            log.info("Chat summary saved - chatSessionId: {}", chatSessionId);
        } catch (BbaekkomException e) {
            log.warn(
                    "Chat summary processing failed - chatSessionId: {}, errorCode: {}, message: {}",
                    chatSessionId,
                    e.getErrorCode().name(),
                    e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected chat summary processing error - chatSessionId: {}", chatSessionId, e);
        }
    }
}
