package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiTalkRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ChatAiTalkMessageDispatcher {

    private final ChatAiTalkMessageProcessor chatAiTalkMessageProcessor;

    public void dispatch(ChatAiTalkRequest request) {
        chatAiTalkMessageProcessor.process(request)
                .subscribe();
    }
}
