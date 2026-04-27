package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiMessageRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ChatAiMessageDispatcher {

    private final ChatAiMessageProcessor chatAiMessageProcessor;

    public void dispatch(Long chatSessionId, ChatAiMessageRequest request, Boolean isInterrupted) {
        chatAiMessageProcessor.process(chatSessionId, request, isInterrupted)
                .subscribe();
    }
}
