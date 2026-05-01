package com.samulnori.bbaekkom.domain.chat.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatConversationTtsResponse {

    private final String contentType;
    private final String encoding;
    private final Integer sampleRateHertz;
    private final String base64;
}
