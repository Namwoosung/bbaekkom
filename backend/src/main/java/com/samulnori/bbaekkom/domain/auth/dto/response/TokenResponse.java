package com.samulnori.bbaekkom.domain.auth.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;

/**
 * 로그인/회원가입 응답 DTO.
 * isNewUser=true: 신규 가입 (201), isNewUser=false: 기존 회원 로그인 (200).
 */
@Getter
@Builder
public class TokenResponse {

    private final String accessToken;
    private final String refreshToken;
    /** 항상 "Bearer" */
    private final String tokenType;
    /** 신규 가입자 여부. true: 신규 가입, false: 기존 회원 로그인 */
    private final boolean isNewUser;
    /** 사용자의 PIN 번호 설정 여부 */
    private final boolean hasPin;

    @JsonProperty("isNewUser")
    public boolean isNewUser() {
        return isNewUser;
    }
}
