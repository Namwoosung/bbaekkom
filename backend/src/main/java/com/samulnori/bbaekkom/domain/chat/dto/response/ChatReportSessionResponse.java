package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatReportSessionResponse {

    private final Integer actualDurationSeconds;
    private final LocalDateTime startedAt;
    private final LocalDateTime endedAt;

    public static ChatReportSessionResponse from(ChatSession chatSession) {
        return ChatReportSessionResponse.builder()
                .actualDurationSeconds(chatSession.getActualDurationSeconds())
                .startedAt(chatSession.getStartedAt())
                .endedAt(chatSession.getEndedAt())
                .build();
    }
}
