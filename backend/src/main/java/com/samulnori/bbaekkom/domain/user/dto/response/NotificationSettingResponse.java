package com.samulnori.bbaekkom.domain.user.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotificationSettingResponse {

    private final Boolean isPushEnabled;

    public static NotificationSettingResponse from(Boolean isPushEnabled) {
        return NotificationSettingResponse.builder()
                .isPushEnabled(isPushEnabled)
                .build();
    }
}
