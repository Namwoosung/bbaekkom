package com.samulnori.bbaekkom.domain.chat.dto.response;

import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatEndResponse {

    private final String chatSessionId;

    private final Integer actualDurationSeconds;

    private final LocalDateTime endedAt;
}
