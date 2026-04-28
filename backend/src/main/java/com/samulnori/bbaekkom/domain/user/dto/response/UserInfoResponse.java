package com.samulnori.bbaekkom.domain.user.dto.response;

import com.samulnori.bbaekkom.domain.user.entity.User;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class UserInfoResponse {

    private final String email;
    private final String provider;
    private final Boolean isPushEnabled;
    private final Boolean hasPin;

    public static UserInfoResponse from(User user) {
        return UserInfoResponse.builder()
                .email(user.getEmail())
                .provider(user.getProvider())
                .isPushEnabled(user.getIsPushEnabled())
                .hasPin(user.getPinHash() != null)
                .build();
    }
}
