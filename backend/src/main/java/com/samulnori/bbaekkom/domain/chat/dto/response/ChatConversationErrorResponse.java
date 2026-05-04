package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.samulnori.bbaekkom.common.enums.ChatConversationEventType;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatConversationErrorResponse {

    private final ChatConversationEventType type;
    private final String chatSessionId;
    private final String errorCode;
    private final String message;

    public static ChatConversationErrorResponse from(
            String encodedSessionId,
            String errorCode,
            String message) {

        return ChatConversationErrorResponse.builder()
                .type(ChatConversationEventType.AI_MESSAGE_FAILED)
                .chatSessionId(encodedSessionId)
                .errorCode(errorCode)
                .message(message)
                .build();
    }
}
