package com.samulnori.bbaekkom.domain.chat.client.dto.response;

import com.fasterxml.jackson.annotation.JsonAutoDetect;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@JsonIgnoreProperties(ignoreUnknown = true)
@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChatAiMessageResponse {

    @JsonProperty("chat_session_id")
    private Long chatSessionId;
    private Boolean isInterrupted;
    private ChatAiUserMessageResponse user;
    private ChatAiMemoryResponse memory;
    private ChatAiAssistantMessageResponse response;
    private ChatAiMessageMetricsResponse metrics;
}
