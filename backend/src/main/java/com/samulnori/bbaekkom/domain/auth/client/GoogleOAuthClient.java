package com.samulnori.bbaekkom.domain.auth.client;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Google SDK 기반 OAuth 클라이언트.
 */
@Component
public class GoogleOAuthClient implements OAuthClient {

    private static final String TOKEN_INFO_URL = "https://oauth2.googleapis.com/tokeninfo";

    @Value("${oauth.google.client-id}")
    private String clientId;

    private final RestClient restClient = RestClient.create();

    @Override
    public String getEmail(String idToken) {
        try {
            String uri = UriComponentsBuilder.fromHttpUrl(TOKEN_INFO_URL)
                    .queryParam("id_token", idToken)
                    .toUriString();

            GoogleTokenInfoResponse response = restClient.get()
                    .uri(uri)
                    .retrieve()
                    .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                            (req, res) -> {
                                throw new BbaekkomException(ErrorCode.OAUTH_TOKEN_INVALID);
                            })
                    .body(GoogleTokenInfoResponse.class);

            if (response == null || response.email() == null) {
                throw new BbaekkomException(ErrorCode.OAUTH_EMAIL_NOT_PROVIDED);
            }

            // aud(audience) 검증: 우리 앱의 클라이언트 ID와 일치해야 함
            if (!clientId.equals(response.aud())) {
                throw new BbaekkomException(ErrorCode.OAUTH_TOKEN_INVALID);
            }

            return response.email();

        } catch (RestClientException e) {
            throw new BbaekkomException(ErrorCode.OAUTH_TOKEN_INVALID);
        }
    }

    @Override
    public String getProviderName() {
        return "google";
    }

    // 구글 tokeninfo 응답 파싱용 record
    private record GoogleTokenInfoResponse(
            String email,
            String aud,
            String sub
    ) {}
}
