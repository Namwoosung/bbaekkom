package com.samulnori.bbaekkom.domain.chat.client.dto.request;

import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatAiSummaryRequest {

    private final String chatSessionId;
    private final ChatAiSummaryCharacterRequest character;
    private final List<ChatAiSummaryMessageRequest> messages;

    public static ChatAiSummaryRequest of(
            String encodedSessionId,
            ChatSession chatSession,
            List<ChatMessage> messages) {

        return ChatAiSummaryRequest.builder()
                .chatSessionId(encodedSessionId)
                .character(ChatAiSummaryCharacterRequest.from(chatSession.getCharacter()))
                .messages(messages.stream()
                        .map(ChatAiSummaryMessageRequest::from)
                        .toList())
                .build();
    }
}
