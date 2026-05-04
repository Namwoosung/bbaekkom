package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatPersistedMessageResult {

    private final ChatMessage userMessage;
    private final ChatMessage systemMessage;
}
