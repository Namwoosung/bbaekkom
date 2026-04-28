package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.samulnori.bbaekkom.common.enums.SenderType;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatMessageResponse {

    private final Long messageId;
    private final SenderType senderType;
    private final String content;
    private final boolean isInterrupted;
    private final LocalDateTime createdAt;

    public static ChatMessageResponse from(ChatMessage chatMessage) {
        return ChatMessageResponse.builder()
                .messageId(chatMessage.getId())
                .senderType(chatMessage.getSenderType())
                .content(chatMessage.getContent())
                .isInterrupted(chatMessage.getIsInterrupted())
                .createdAt(chatMessage.getCreatedAt())
                .build();
    }
}
