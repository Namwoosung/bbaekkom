package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatReportDetailResponse {

    private final Long profileId;
    private final String chatSessionId;
    private final ChatReportCharacterResponse character;
    private final ChatReportSessionResponse chatSession;
    private final ChatReportSummaryResponse summary;

    public static ChatReportDetailResponse from(
            Long profileId,
            String encodedSessionId,
            ChatSession chatSession) {

        return ChatReportDetailResponse.builder()
                .profileId(profileId)
                .chatSessionId(encodedSessionId)
                .character(ChatReportCharacterResponse.from(chatSession.getCharacter()))
                .chatSession(ChatReportSessionResponse.from(chatSession))
                .summary(ChatReportSummaryResponse.from(chatSession))
                .build();
    }
}
