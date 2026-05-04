package com.samulnori.bbaekkom.domain.chat.client;

import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiMessageRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import reactor.core.publisher.Mono;

public interface ChatAiClient {

    Mono<ChatAiMessageResponse> processMessage(Long chatSessionId, ChatAiMessageRequest request, Boolean isInterrupted);
}
