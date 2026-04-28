package com.samulnori.bbaekkom.domain.auth.client;

/**
 * OAuth 제공자별 사용자 이메일 조회를 추상화하는 인터페이스.
 * 각 제공자(Kakao, Google)는 이 인터페이스를 구현합니다.
 */
public interface OAuthClient {

    /**
     * 제공자 토큰으로 사용자 이메일을 조회합니다.
     *
     * @param token Kakao: accessToken, Google: idToken
     * @return 사용자 이메일
     */
    String getEmail(String token);

    /**
     * 제공자 이름을 반환합니다. (URL 경로 변수와 일치해야 함)
     *
     * @return 제공자 이름 (예: "kakao", "google")
     */
    String getProviderName();
}
