package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatReportSummaryResponse {

    private final String conversationSummary;

    public static ChatReportSummaryResponse from(ChatSession chatSession) {
        return ChatReportSummaryResponse.builder()
                .conversationSummary(chatSession.getConversationSummary())
                .build();
    }
}
