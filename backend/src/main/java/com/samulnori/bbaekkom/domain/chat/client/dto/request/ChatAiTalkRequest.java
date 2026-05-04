package com.samulnori.bbaekkom.domain.chat.client.dto.request;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatAiTalkRequest {

    private final Long chatSessionId;
    private final byte[] fileContent;
    private final String fileName;
    private final String contentType;
    private final Boolean isInterrupted;
    private final ChatAiTalkContextRequest context;
}
