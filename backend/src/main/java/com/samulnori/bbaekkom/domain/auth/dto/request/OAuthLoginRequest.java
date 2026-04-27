package com.samulnori.bbaekkom.domain.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Getter;
import lombok.extern.jackson.Jacksonized;

/**
 * 소셜 로그인 요청 DTO.
 */
@Getter
@Builder
@Jacksonized
public class OAuthLoginRequest {

    /** 소셜 로그인 제공자 (KAKAO, GOOGLE) */
    @NotBlank(message = "provider는 필수입니다.")
    private final String provider;

    /** SDK에서 발급받은 토큰 (Kakao: accessToken, Google: idToken) */
    @NotBlank(message = "providerToken은 필수입니다.")
    private final String providerToken;
}
