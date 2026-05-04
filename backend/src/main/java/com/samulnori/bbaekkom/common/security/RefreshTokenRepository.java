package com.samulnori.bbaekkom.common.security;

import java.util.Optional;
import java.util.concurrent.TimeUnit;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

/**
 * Redis를 사용하는 Refresh Token 저장소.
 * 키 구조: {@code "refresh:{userId}"}
 */
@Repository
@RequiredArgsConstructor
public class RefreshTokenRepository {

    private static final String KEY_PREFIX = "refresh:";

    private final RedisTemplate<String, String> redisTemplate;

    /**
     * Refresh Token을 Redis에 저장합니다. TTL이 지나면 자동으로 삭제됩니다.
     *
     * @param userId       사용자 ID
     * @param refreshToken 저장할 Refresh Token 문자열
     * @param ttlSeconds   TTL (초 단위)
     */
    public void save(Long userId, String refreshToken, long ttlSeconds) {
        redisTemplate.opsForValue().set(buildKey(userId), refreshToken, ttlSeconds, TimeUnit.SECONDS);
    }

    /**
     * Redis에서 Refresh Token을 조회합니다.
     *
     * @param userId 사용자 ID
     * @return 저장된 Refresh Token (없으면 empty)
     */
    public Optional<String> find(Long userId) {
        return Optional.ofNullable(redisTemplate.opsForValue().get(buildKey(userId)));
    }

    /**
     * Redis에서 Refresh Token을 삭제합니다. 로그아웃 시 호출합니다.
     *
     * @param userId 사용자 ID
     */
    public void delete(Long userId) {
        redisTemplate.delete(buildKey(userId));
    }

    /** Redis 키를 {@code "refresh:{userId}"} 형태로 생성합니다. */
    private String buildKey(Long userId) {
        return KEY_PREFIX + userId;
    }
}
