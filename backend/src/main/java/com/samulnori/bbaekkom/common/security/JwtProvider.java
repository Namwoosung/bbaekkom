package com.samulnori.bbaekkom.common.security;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * JWT Access Token / Refresh Token 생성, 파싱, 검증을 담당하는 유틸리티 컴포넌트.
 * subject에 userId(Long)를 저장하며 HS256 알고리즘으로 서명합니다.
 */
@Component
public class JwtProvider {

    /** Base64 인코딩된 HS256 시크릿 키 */
    @Value("${jwt.secret}")
    private String secret;

    /** Access Token 만료 시간 (밀리초) */
    @Value("${jwt.access-expiry}")
    private long accessExpiry;

    /** Refresh Token 만료 시간 (밀리초) */
    @Value("${jwt.refresh-expiry}")
    private long refreshExpiry;

    // ────────────────────────────────────────────
    // 토큰 생성
    // ────────────────────────────────────────────

    /**
     * Access Token을 생성합니다.
     *
     * @param userId 토큰 subject에 담을 사용자 ID
     * @return 서명된 Access Token 문자열
     */
    public String generateAccessToken(Long userId) {
        return buildToken(userId, accessExpiry);
    }

    /**
     * Refresh Token을 생성합니다.
     *
     * @param userId 토큰 subject에 담을 사용자 ID
     * @return 서명된 Refresh Token 문자열
     */
    public String generateRefreshToken(Long userId) {
        return buildToken(userId, refreshExpiry);
    }

    // ────────────────────────────────────────────
    // 토큰 파싱 / 검증
    // ────────────────────────────────────────────

    /**
     * 토큰에서 사용자 ID를 추출합니다.
     *
     * @param token JWT 문자열
     * @return 토큰 subject에 담긴 userId
     * @throws BbaekkomException 토큰이 만료되었거나 유효하지 않은 경우
     */
    public Long extractUserId(String token) {
        return Long.parseLong(parseClaims(token).getSubject());
    }

    /**
     * 토큰의 유효성을 검사합니다.
     *
     * @param token JWT 문자열
     * @throws BbaekkomException 토큰이 만료되었거나 유효하지 않은 경우
     */
    public void validateToken(String token) {
        parseClaims(token);
    }

    /** JWT Claims를 파싱하고, 만료·유효성 오류를 BbaekkomException으로 변환합니다. */
    private Claims parseClaims(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(getSigningKey())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (ExpiredJwtException e) {
            throw new BbaekkomException(ErrorCode.EXPIRED_TOKEN);
        } catch (JwtException | IllegalArgumentException e) {
            throw new BbaekkomException(ErrorCode.INVALID_TOKEN);
        }
    }

    /** 주어진 userId와 만료 시간으로 JWT를 빌드합니다. */
    private String buildToken(Long userId, long expiryMs) {
        Date now = new Date();
        return Jwts.builder()
                .subject(userId.toString())
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expiryMs))
                .signWith(getSigningKey())
                .compact();
    }

    /** application.yml의 Base64 시크릿으로 HS256 SecretKey를 생성합니다. */
    private SecretKey getSigningKey() {
        byte[] keyBytes = Decoders.BASE64.decode(secret);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    /**
     * Refresh Token 만료 시간(밀리초)을 반환합니다.
     *
     * @return Refresh Token 만료 시간 (ms)
     */
    public long getRefreshExpiry() {
        return refreshExpiry;
    }
}
