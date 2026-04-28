package com.samulnori.bbaekkom.domain.auth.client;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Kakao SDK 기반 OAuth 클라이언트.
 */
@Component
public class KakaoOAuthClient implements OAuthClient {

    private static final String USER_INFO_URL = "https://kapi.kakao.com/v2/user/me";
    private final RestClient restClient = RestClient.create();

    @Override
    public String getEmail(String accessToken) {
        try {
            KakaoUserResponse response = restClient.get()
                    .uri(USER_INFO_URL)
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                            (req, res) -> {
                                throw new BbaekkomException(ErrorCode.OAUTH_TOKEN_INVALID);
                            })
                    .body(KakaoUserResponse.class);

            if (response == null || response.kakaoAccount() == null
                    || response.kakaoAccount().email() == null) {
                throw new BbaekkomException(ErrorCode.OAUTH_EMAIL_NOT_PROVIDED);
            }

            return response.kakaoAccount().email();

        } catch (RestClientException e) {
            throw new BbaekkomException(ErrorCode.OAUTH_TOKEN_INVALID);
        }
    }

    @Override
    public String getProviderName() {
        return "kakao";
    }

    // 카카오 응답 파싱용 record
    private record KakaoUserResponse(
            @JsonProperty("kakao_account") KakaoAccount kakaoAccount
    ) {
        private record KakaoAccount(String email) {}
    }
}
