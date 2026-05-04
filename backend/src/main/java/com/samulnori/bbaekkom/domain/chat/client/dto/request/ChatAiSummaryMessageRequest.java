package com.samulnori.bbaekkom.domain.chat.client.dto.request;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.samulnori.bbaekkom.common.enums.SenderType;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatAiSummaryMessageRequest {

    private final SenderType senderType;
    private final String content;
    @JsonProperty("isInterrupted")
    private final boolean isInterrupted;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private final LocalDateTime createdAt;

    public static ChatAiSummaryMessageRequest from(ChatMessage chatMessage) {
        return ChatAiSummaryMessageRequest.builder()
                .senderType(chatMessage.getSenderType())
                .content(chatMessage.getContent())
                .isInterrupted(chatMessage.getIsInterrupted())
                .createdAt(chatMessage.getCreatedAt())
                .build();
    }
}
