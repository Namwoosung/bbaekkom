package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.domain.chat.client.ChatAiTalkClient;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiTalkRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatAiTalkMessageProcessor {

    private final ChatAiTalkClient chatAiTalkClient;
    private final ChatMessagePersistenceService chatMessagePersistenceService;
    private final ChatConversationSseService chatConversationSseService;

    public Mono<Void> process(ChatAiTalkRequest request) {
        Long chatSessionId = request.getChatSessionId();
        return chatAiTalkClient.talk(request)
                .flatMap(response -> Mono.fromRunnable(
                                () -> persistAndSend(chatSessionId, request.getIsInterrupted(), response))
                        .subscribeOn(Schedulers.boundedElastic()))
                .doOnError(BbaekkomException.class, e -> log.warn(
                        "AI talk pipeline failed - chatSessionId: {}, errorCode: {}, message: {}",
                        chatSessionId,
                        e.getErrorCode().name(),
                        e.getMessage()))
                .doOnError(e -> !(e instanceof BbaekkomException),
                        e -> log.error("Unexpected AI talk pipeline error - chatSessionId: {}", chatSessionId, e))
                .onErrorResume(e -> {
                    chatConversationSseService.sendFailed(chatSessionId, e);
                    return Mono.empty();
                })
                .then();
    }

    private void persistAndSend(Long chatSessionId, Boolean isInterrupted, ChatAiMessageResponse response) {
        ChatPersistedMessageResult persistedMessages =
                chatMessagePersistenceService.saveAiProcessedMessages(chatSessionId, isInterrupted, response);
        chatConversationSseService.sendCompleted(chatSessionId, persistedMessages, response);

        log.info(
                "AI talk pipeline completed - chatSessionId: {}, isInterrupted: {}",
                chatSessionId,
                isInterrupted);
    }
}
