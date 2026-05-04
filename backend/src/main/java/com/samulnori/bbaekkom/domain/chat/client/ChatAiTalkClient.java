package com.samulnori.bbaekkom.domain.chat.client;

import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiTalkRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import reactor.core.publisher.Mono;

public interface ChatAiTalkClient {

    Mono<ChatAiMessageResponse> talk(ChatAiTalkRequest request);
}
