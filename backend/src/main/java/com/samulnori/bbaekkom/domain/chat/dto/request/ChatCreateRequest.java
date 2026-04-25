package com.samulnori.bbaekkom.domain.chat.dto.request;

import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.AccessLevel;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChatCreateRequest {

    private Long characterId;

    private Integer requestedTimerMinutes;

    @Builder
    private ChatCreateRequest(Long characterId, Integer requestedTimerMinutes) {
        this.characterId = characterId;
        this.requestedTimerMinutes = requestedTimerMinutes;
    }
}
