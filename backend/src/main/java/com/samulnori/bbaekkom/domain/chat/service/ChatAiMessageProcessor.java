package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.domain.chat.client.ChatAiClient;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiMessageRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatAiMessageProcessor {

    private final ChatAiClient chatAiClient;

    public Mono<Void> process(Long chatSessionId, ChatAiMessageRequest request, Boolean isInterrupted) {
        return chatAiClient.processMessage(request)
                .doOnSuccess(response -> logSuccess(chatSessionId, isInterrupted, response))
                .doOnError(BbaekkomException.class, e -> log.warn(
                        "AI chat message delivery failed - chatSessionId: {}, errorCode: {}, message: {}",
                        chatSessionId,
                        e.getErrorCode().name(),
                        e.getMessage()))
                .doOnError(e -> !(e instanceof BbaekkomException),
                        e -> log.error("Unexpected AI chat message delivery error - chatSessionId: {}", chatSessionId, e))
                .onErrorResume(e -> Mono.empty())
                .then();
    }

    private void logSuccess(Long chatSessionId, Boolean isInterrupted, ChatAiMessageResponse response) {
        // TODO. Persist STT user text and AI assistant text in follow-up tickets.
        // TODO. Send SSE conversation event in a follow-up ticket.
        // TODO. Apply chatSessionId FIFO queue and interrupt policy in a follow-up ticket.
        log.info(
                "AI chat message delivered - chatSessionId: {}, isInterrupted: {}, userTextExists: {}, aiTextExists: {}",
                chatSessionId,
                isInterrupted,
                hasText(response.getUser() == null ? null : response.getUser().getText()),
                hasText(response.getAi() == null ? null : response.getAi().getText()));
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
