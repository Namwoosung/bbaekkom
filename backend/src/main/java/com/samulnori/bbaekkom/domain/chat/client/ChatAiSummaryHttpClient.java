package com.samulnori.bbaekkom.domain.chat.client;

import com.samulnori.bbaekkom.common.dto.AiApiResponse;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiSummaryRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiSummaryResponse;
import java.util.concurrent.TimeoutException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@Slf4j
@Component
public class ChatAiSummaryHttpClient implements ChatAiSummaryClient {

    private static final String SUMMARY_URI = "/api/v1/chat/summary";
    private static final ParameterizedTypeReference<AiApiResponse<ChatAiSummaryResponse>> RESPONSE_TYPE =
            new ParameterizedTypeReference<>() {
            };

    private final WebClient aiWebClient;

    public ChatAiSummaryHttpClient(@Qualifier("aiWebClient") WebClient aiWebClient) {
        this.aiWebClient = aiWebClient;
    }

    @Override
    public ChatAiSummaryResponse summarize(ChatAiSummaryRequest request) {
        try {
            AiApiResponse<ChatAiSummaryResponse> response = aiWebClient.post()
                    .uri(SUMMARY_URI)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(RESPONSE_TYPE)
                    .block();

            return resolveResponse(response);
        } catch (RuntimeException e) {
            throw mapException(e);
        }
    }

    private ChatAiSummaryResponse resolveResponse(AiApiResponse<ChatAiSummaryResponse> response) {
        if (response == null || !response.isSuccess() || response.getData() == null) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        return response.getData();
    }

    private BbaekkomException mapException(Throwable e) {
        if (e instanceof BbaekkomException bbaekkomException) {
            return bbaekkomException;
        }
        if (e instanceof WebClientResponseException responseException) {
            log.warn(
                    "AI summary response error - status: {}, body: {}",
                    responseException.getStatusCode(),
                    responseException.getResponseBodyAsString());
            return new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        if (isTimeout(e)) {
            return new BbaekkomException(ErrorCode.AI_SERVER_TIMEOUT);
        }
        if (e instanceof WebClientRequestException) {
            return new BbaekkomException(ErrorCode.AI_SERVER_CONNECTION_FAILED);
        }
        return new BbaekkomException(ErrorCode.AI_CHAT_SUMMARY_PROCESSING_FAILED);
    }

    private boolean isTimeout(Throwable e) {
        Throwable current = e;
        while (current != null) {
            if (current instanceof TimeoutException) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }
}
