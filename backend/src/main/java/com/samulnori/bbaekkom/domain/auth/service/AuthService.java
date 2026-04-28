package com.samulnori.bbaekkom.domain.auth.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.security.JwtProvider;
import com.samulnori.bbaekkom.common.security.RefreshTokenRepository;
import com.samulnori.bbaekkom.domain.auth.client.OAuthClient;
import com.samulnori.bbaekkom.domain.auth.dto.response.TokenResponse;
import com.samulnori.bbaekkom.domain.user.entity.User;
import com.samulnori.bbaekkom.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * OAuth 소셜 로그인, 토큰 재발급, 로그아웃 비즈니스 로직.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final List<OAuthClient> oauthClients; // Spring List 주입 기능
    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;
    private final RefreshTokenRepository refreshTokenRepository;

    /**
     * OAuth 소셜 로그인 처리.
     * 신규 사용자는 자동 회원가입 후 isNewUser=true, 기존 사용자는 isNewUser=false를 반환합니다.
     *
     * @param provider      소셜 로그인 제공자 (kakao, google)
     * @param providerToken Kakao: accessToken / Google: idToken
     * @return 발급된 JWT + isNewUser 여부
     */
    @Transactional
    public TokenResponse login(String provider, String providerToken) {
        // provider에 알맞는 클라이언트 구현체 반환
        OAuthClient client = findClient(provider);
        String email = client.getEmail(providerToken);

        boolean isNewUser = userRepository.findByEmail(email).isEmpty();

        User user = userRepository.findByEmail(email)
                .orElseGet(() -> userRepository.save(User.create(email, provider.toLowerCase())));

        return issueTokens(user.getId(), isNewUser, user.getPinHash() != null);
    }

    /**
     * Refresh Token으로 새 Access Token을 발급합니다.
     *
     * @param refreshToken 클라이언트가 보유한 Refresh Token
     * @return 새로 발급된 JWT AccessToken + 기존 RefreshToken
     */
    public TokenResponse refreshToken(String refreshToken) {
        Long userId = jwtProvider.extractUserId(refreshToken);

        String stored = refreshTokenRepository.find(userId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.REFRESH_TOKEN_NOT_FOUND));

        if (!refreshToken.equals(stored)) {
            throw new BbaekkomException(ErrorCode.REFRESH_TOKEN_NOT_FOUND);
        }

        String newAccessToken = jwtProvider.generateAccessToken(userId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.USER_NOT_FOUND));

        return TokenResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .isNewUser(false)
                .hasPin(user.getPinHash() != null)
                .build();
    }

    /**
     * 로그아웃 처리. Redis에서 Refresh Token을 삭제합니다.
     *
     * @param userId 인증된 사용자 ID
     */
    public void logout(Long userId) {
        refreshTokenRepository.delete(userId);
    }

    /** 제공자 이름으로 OAuthClient를 조회합니다. */
    private OAuthClient findClient(String provider) {
        return oauthClients.stream()
                .filter(c -> c.getProviderName().equalsIgnoreCase(provider))
                .findFirst()
                .orElseThrow(() -> new BbaekkomException(ErrorCode.OAUTH_PROVIDER_NOT_SUPPORTED));
    }

    /** JWT 토큰 발급 및 Redis 저장. */
    private TokenResponse issueTokens(Long userId, boolean isNewUser, boolean hasPin) {
        String accessToken = jwtProvider.generateAccessToken(userId);
        String refreshToken = jwtProvider.generateRefreshToken(userId);

        // RefreshTokenRepository는 TTL을 초 단위로 받으므로 ms → s 변환
        refreshTokenRepository.save(userId, refreshToken, jwtProvider.getRefreshExpiry() / 1000);

        return TokenResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .isNewUser(isNewUser)
                .hasPin(hasPin)
                .build();
    }
}
