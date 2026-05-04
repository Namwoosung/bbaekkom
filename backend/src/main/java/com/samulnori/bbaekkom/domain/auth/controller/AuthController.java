package com.samulnori.bbaekkom.domain.auth.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.auth.dto.request.OAuthLoginRequest;
import com.samulnori.bbaekkom.domain.auth.dto.request.TokenRefreshRequest;
import com.samulnori.bbaekkom.domain.auth.dto.response.TokenResponse;
import com.samulnori.bbaekkom.domain.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 인증 관련 API 컨트롤러.
 * 소셜 로그인, 토큰 재발급, 로그아웃 엔드포인트를 제공합니다.
 */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    /**
     * OAuth 소셜 로그인.
     * Kakao: { "provider": "KAKAO", "providerToken": "kakao_access_token" }
     * Google: { "provider": "GOOGLE", "providerToken": "google_id_token" }
     *
     * @param request provider + SDK에서 받은 토큰
     * @return JWT AccessToken + RefreshToken
     */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<TokenResponse>> login(
            @RequestBody @Valid OAuthLoginRequest request) {
        TokenResponse tokenResponse = authService.login(request.getProvider(), request.getProviderToken());

        if (tokenResponse.isNewUser()) {
            return ResponseEntity.status(201).body(ApiResponse.success(201, "회원가입에 성공했습니다.", tokenResponse));
        }
        return ResponseEntity.ok(ApiResponse.success(200, "로그인에 성공했습니다.", tokenResponse));
    }

    /**
     * Access Token 재발급.
     *
     * @param request Refresh Token
     * @return 새 AccessToken + 기존 RefreshToken
     */
    @PostMapping("/token/refresh")
    public ResponseEntity<ApiResponse<TokenResponse>> refresh(
            @RequestBody @Valid TokenRefreshRequest request) {
        TokenResponse tokenResponse = authService.refreshToken(request.getRefreshToken());
        return ResponseEntity.ok(ApiResponse.success(200, "토큰 재발급 성공", tokenResponse));
    }

    /**
     * 로그아웃. Redis에서 Refresh Token을 삭제합니다.
     * Authorization 헤더에 유효한 Access Token이 필요합니다.
     *
     * @param userId 인증된 사용자 ID (JWT에서 추출)
     */
    @DeleteMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @AuthenticationPrincipal Long userId) {
        authService.logout(userId);
        return ResponseEntity.ok(ApiResponse.success(200, "로그아웃 성공"));
    }
}
