package com.samulnori.bbaekkom.domain.chat.dto.response;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatMessageListResponse {

    private final String chatSessionId;
    private final List<ChatMessageResponse> messages;
    private final boolean hasNext;
    private final Long nextCursor;
}
