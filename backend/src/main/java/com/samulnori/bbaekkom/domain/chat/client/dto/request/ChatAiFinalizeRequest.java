package com.samulnori.bbaekkom.domain.chat.client.dto.request;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class ChatAiFinalizeRequest {

    private final Session session;

    @Getter
    @Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class Session {
        private final Long chatSessionId;
        private final Integer requestedTimerMinutes;
        private final Integer actualDurationSeconds;
        private final LocalDateTime startedAt;
        private final LocalDateTime endedAt;
        private final Boolean isActive;
    }
}
