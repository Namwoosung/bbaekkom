package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.samulnori.bbaekkom.common.enums.SenderType;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatConversationUserResponse {

    private final Long messageId;
    private final SenderType senderType;
    private final String content;
    private final boolean isInterrupted;
    private final LocalDateTime createdAt;

    public static ChatConversationUserResponse from(ChatMessage userMessage) {
        return ChatConversationUserResponse.builder()
                .messageId(userMessage.getId())
                .senderType(userMessage.getSenderType())
                .content(userMessage.getContent())
                .isInterrupted(userMessage.getIsInterrupted())
                .createdAt(userMessage.getCreatedAt())
                .build();
    }
}
