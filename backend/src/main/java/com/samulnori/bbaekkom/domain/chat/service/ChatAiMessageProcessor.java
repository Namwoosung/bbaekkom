package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.chat.client.ChatAiClient;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiMessageRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiAssistantMessageResponse;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiUserMessageResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatMessageRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import com.samulnori.bbaekkom.domain.chat.service.result.ChatPersistedMessageResult;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatAiMessageProcessor {

    private final ChatAiClient chatAiClient;
    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatConversationSseService chatConversationSseService;
    private final TransactionTemplate transactionTemplate;

    public Mono<Void> process(Long chatSessionId, ChatAiMessageRequest request, Boolean isInterrupted) {
        return chatAiClient.processMessage(chatSessionId, request, isInterrupted)
                .flatMap(response -> Mono.fromRunnable(
                                () -> persistAndLogSuccess(chatSessionId, isInterrupted, response))
                        .subscribeOn(Schedulers.boundedElastic()))
                .doOnError(BbaekkomException.class, e -> log.warn(
                        "AI chat message delivery failed - chatSessionId: {}, errorCode: {}, message: {}",
                        chatSessionId,
                        e.getErrorCode().name(),
                        e.getMessage()))
                .doOnError(e -> !(e instanceof BbaekkomException),
                        e -> log.error("Unexpected AI chat message delivery error - chatSessionId: {}", chatSessionId, e))
                .onErrorResume(e -> {
                    chatConversationSseService.sendFailed(chatSessionId, e);
                    return Mono.empty();
                })
                .then();
    }

    private ChatPersistedMessageResult saveAiProcessedMessages(
            @NonNull Long chatSessionId,
            @NonNull Boolean isInterrupted,
            @NonNull ChatAiMessageResponse response) {

        String userText = extractUserText(response);
        String assistantText = extractAssistantText(response);
        validateMessageTexts(userText, assistantText);

        ChatSession chatSession = chatSessionRepository.findById(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

        ChatMessage userMessage = Objects.requireNonNull(
                ChatMessage.createUserMessage(
                        chatSession,
                        userText,
                        isInterrupted));
        ChatMessage systemMessage = Objects.requireNonNull(
                ChatMessage.createSystemMessage(
                        chatSession,
                        assistantText,
                        extractResponseLatencyMs(response)));

        ChatMessage savedUserMessage = chatMessageRepository.save(userMessage);
        ChatMessage savedSystemMessage = chatMessageRepository.save(systemMessage);

        return ChatPersistedMessageResult.builder()
                .userMessage(savedUserMessage)
                .systemMessage(savedSystemMessage)
                .build();
    }

    private void persistAndLogSuccess(Long chatSessionId, Boolean isInterrupted, ChatAiMessageResponse response) {
        ChatPersistedMessageResult persistedMessages = transactionTemplate.execute(
                status -> saveAiProcessedMessages(chatSessionId, isInterrupted, response));

        chatConversationSseService.sendCompleted(chatSessionId, Objects.requireNonNull(persistedMessages), response);
        // TODO. Apply chatSessionId FIFO queue and interrupt policy in a follow-up ticket.
        log.info(
                "AI chat message delivered - chatSessionId: {}, isInterrupted: {}, userTextExists: {}, aiTextExists: {}",
                chatSessionId,
                isInterrupted,
                hasText(response.getUser() == null ? null : response.getUser().getText()),
                hasText(response.getResponse() == null ? null : response.getResponse().getText()));
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String extractUserText(ChatAiMessageResponse response) {
        if (response == null) {
            return null;
        }

        ChatAiUserMessageResponse user = response.getUser();
        if (user == null) {
            return null;
        }
        return user.getText();
    }

    private String extractAssistantText(ChatAiMessageResponse response) {
        if (response == null) {
            return null;
        }

        ChatAiAssistantMessageResponse assistant = response.getResponse();
        if (assistant == null) {
            return null;
        }
        return assistant.getText();
    }

    private void validateMessageTexts(String userText, String assistantText) {
        if (isBlank(userText) || isBlank(assistantText)) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private Integer extractResponseLatencyMs(ChatAiMessageResponse response) {
        if (response == null || response.getMetrics() == null) {
            return null;
        }
        return response.getMetrics().getLatencyMs();
    }
}
