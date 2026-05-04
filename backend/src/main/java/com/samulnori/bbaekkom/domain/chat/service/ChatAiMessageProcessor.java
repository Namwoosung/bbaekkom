package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.domain.chat.client.ChatAiClient;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiMessageRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatAiMessageProcessor {

    private final ChatAiClient chatAiClient;
    private final ChatMessagePersistenceService chatMessagePersistenceService;
    private final ChatConversationSseService chatConversationSseService;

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

    private void persistAndLogSuccess(Long chatSessionId, Boolean isInterrupted, ChatAiMessageResponse response) {
        ChatPersistedMessageResult persistedMessages =
                chatMessagePersistenceService.saveAiProcessedMessages(chatSessionId, isInterrupted, response);

        chatConversationSseService.sendCompleted(chatSessionId, persistedMessages, response);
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
}
