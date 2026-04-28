package com.samulnori.bbaekkom.domain.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Getter;
import lombok.extern.jackson.Jacksonized;

/**
 * Access Token 재발급 요청 DTO.
 */
@Getter
@Builder
@Jacksonized
public class TokenRefreshRequest {

    @NotBlank(message = "refreshToken은 필수입니다.")
    private final String refreshToken;
}
